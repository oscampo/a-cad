<!-- es: 2b30c435c5 -->
# 11. File and export

Saving and opening drawings (also in a GitHub repository) and exporting to PNG, PDF, SVG, DXF and SVG for laser cutting.

[← 10. Style, layers and view](10-estilo-capas-y-vista.md) · [Index](README.md) · [12. Keyboard shortcuts →](12-atajos-de-teclado.md)

---

## File button

![File](../icons/save.svg) **File button** (bar, between the menu and help) opens the [dropdown](desplegables.md#file) with:

- ![New drawing](../icons/file-plus.svg) **New**, ![Open](../icons/folder-open.svg) **Open** and ![Save](../icons/save.svg) **Save**
- **GitHub**: open, save and set up
- **Insert**: image and library
- ![Data](../icons/database.svg) **Data**
- ![Export](../icons/export.svg) **Export…**

## Export

![Export](../icons/export.svg) **Export…** opens a box with all the formats, each with a line saying what it is for:

- ![PDF](../icons/pdf.svg) **PDF**: vector sheets, to print or share.
- ![PNG](../icons/png.svg) **PNG**: image of the drawing.
- ![SVG](../icons/svg.svg) **SVG**: vector, to edit in another program.
- ![SVG for laser cutting](../icons/laser.svg) **SVG for laser cutting**: real scale in mm, with cut and mark (opens its options).
- ![DXF](../icons/dxf.svg) **DXF**: for AutoCAD and other CAD programs.

The last format you used is highlighted; the order does not change.

## GitHub

![Open from GitHub](../icons/folder-open.svg) **GitHub** (File → Save to GitHub / Open from GitHub / ![Set up GitHub](../icons/props.svg) Set up GitHub) saves and opens .json files in a **private repository**.

It lets you continue a drawing on another device and keep the version history (each save is a commit).

### Setup

Done once per device. You are asked for:

- Repository (`user/repository`).
- Branch.
- Folder.
- A **fine-grained personal access token** (GitHub → Settings → Developer settings → Fine-grained tokens) limited to that single repository with the "Contents: Read and write" permission.

### Token security

The token stays only in this browser's storage and is not included in the files or the .json.

Anyone with access to your browser could use it, which is why the minimum permission and a repository used only for drawings are advisable.

### Conflicts and connection

If the file changed on GitHub since the last time you opened or saved it here (for example, you edited it on another device), the app asks before overwriting. There is no automatic merge: one version wins.

It does not work offline (local saving is still available).

### History

The history is visible on GitHub, in the file's tab → History.

## Managing GitHub files

**GitHub files** (File → [Open from GitHub](#github)) is the list of the drawings in the repository. Tapping a name opens it.

### Select and act on several

Each row has a checkbox to **select several** ("All" / "None"). On the selection:

- **Trash:** moves to the repository's `_papelera` subfolder, does not delete.
- **Rename:** one at a time.
- **Duplicate:** creates "name copia.json".
- **Protect** / "Remove protection".

### Trash

The **Trash** tab lets you **Restore** or **Delete permanently**.

Delete permanently is irreversible from the app; the file remains in GitHub's git history.

### Protect

A **protected** file (🔒) asks for a second confirmation to go to the trash and another to be deleted completely.

The mark is saved in the repository (`_ipad-cad.json`, inside the configured folder), so it applies on all your devices, and travels with the file when it is renamed or moved.

### Move, rename and batches

Moving and renaming create the destination and then delete the original: if something fails halfway you are left with an extra copy, the file is never lost.

Each operation is a commit. In large batches GitHub may throttle consecutive writes, and the notice lists what could not be done.

### Current drawing

Above the list appears **Current drawing**: the automatic save of this device (the time of the last save and how many elements it has), with "Save to GitHub" and "Discard and start new".

It exists only on this device and reopens by itself when the app starts.

### Date, search and sort

- **Date:** each file shows the **date of its last change** (requested from GitHub in the background, one per file; a renamed or restored file counts from that move).
- **Search box:** filters by name, ignoring case and accents. What the filter hides is not selected and does not receive actions.
- **Sort:** the button toggles name / date (most recent first).

## Save / Open

The drawing is saved to a .json file (it asks for the name).

In addition, the app remembers the last drawing **only in this browser**: save a .json to back it up.

### Google Drive, iCloud and other folders

On iPad, iPhone and Android, **Save** (and also the PNG, PDF, SVG and DXF exports) opens the system **Share** sheet: **Save to Files** lets you choose the folder, including **Google Drive** (with the Google Drive app installed), iCloud or the device. **Open** uses the system file picker, which also shows Google Drive. On a PC, Chrome and Edge open the system **Save as** dialog to choose the folder: with **Google Drive for desktop** installed, the Google Drive one (drive G: on Windows); in other browsers the file is downloaded. To open, the file picker also reaches that folder.

If the file takes a while to generate (a large PDF), «… is ready» appears with the **Save or share…** button (on a PC, **Save…**): the system asks for a new tap or click to open the sheet or the dialog.

## Device data

![Data](../icons/folder-open.svg) **File → Data…** shows the data folder of this device, shared by all drawings: the texts saved by `wfile(valor, Nombre)` and read by `rfile(Nombre)` (see [Data between drawings](funciones.md#data-between-drawings)), and the audio files.

### Import and manage

**Import…** adds a file. For an audio file you give a name; it is reduced to one channel, 16 kHz and 8 bits (about 16 KB per second) and plays with `play("nombre")` (see [Sounds](funciones.md#sounds)).

Each item can be **tested** (audio), **exported** and **deleted**.

### What travels with the drawing

- When a drawing is saved it carries the audio files it names in quotes (also inside a library).
- When opened, it restores them if they are missing on the device, without overwriting one that already exists with that name (if it is different, it warns and uses the one on the device).
- A name built from a variable, such as `play(n)`, is not detected and does not travel with the drawing.
- The `wfile` texts do not travel with the drawing.

## PNG

![PNG](../icons/png.svg) **PNG** is an image of the drawing.

![SVG](../icons/svg.svg) **SVG**: vector.

## PDF

![PDF](../icons/pdf.svg) **PDF** creates a PDF file with one sheet per page of the drawing and saves it like any other file (on iPad: Downloads, or Share → Save to Files).

- It is **vector**: lines, fills, graphs and equations stay sharp at any zoom, and the text can be selected and searched.
- Each sheet has the exact page size (letter or A4), with no added margins or headers; whatever falls outside the sheet does not appear. Without a page, a single sheet the size of the drawing comes out.
- **Fonts**: they are embedded in the PDF: TeX Gyre Termes for Times (the same design and the same widths; it is the one used for equations) and Liberation for Helvetica/Arial and Courier New (only the letters used), which measure the same as the screen fonts, so the text sits in the same place. Other fonts (Palatino, Optima, the handwritten ones…) come out in the closest Liberation, fitted to the same width. A letter that none of them has is replaced by the closest one (for example `⋅` by `·`); if there is no replacement, the final message names it.
- Line widths and the lettering of dimensions and graphs come out as they look on screen at actual size.
- If a graph is still being calculated, wait until it finishes.
- The first time it downloads the fonts (between 140 and 400 KB per style); after that it works offline.

## SVG CUT

![SVG for laser cutting](../icons/laser.svg) **SVG CUT** (laser cutting): SVG at real scale in mm.

Each *line class* (type, color and width) is assigned to:

- **Cut** (cut color, red by default).
- **Mark** (another color, for example folds).
- **Skip.**

The file has two groups, "cut" and "mark". Dimensions, texts, points and fills are not exported.

---

[← 10. Style, layers and view](10-estilo-capas-y-vista.md) · [Index](README.md) · [12. Keyboard shortcuts →](12-atajos-de-teclado.md)
