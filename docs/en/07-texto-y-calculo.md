# 7. Text and calculation

Texts that calculate: assignments, outputs, formulas with AsciiMath, vectors and matrices, your own functions and the reading order of the page. Examples with a result are checked against the app engine in the automated tests (`test/calcref.test.mjs`).

The full list of functions and operators, with examples, is in [Functions and operators](funciones.md).

[← 6. Dimensions](06-cotas.md) · [Index](README.md) · [8. Splines and paths (cams and trajectories) →](08-splines-y-trazados.md)

---

## Write a text (T)

Tap where the insertion point goes and type right there, no dialog. What you type is an **equation**: it is saved as a `$$…$$` block, so you do not type the delimiters (you see them in the text properties, double tap). While you type, **the equation appears drawn above the entry** exactly as written, even if incomplete (`a/` shows as *a* over a bar, as on asciimath.org); a script (`%`) shows open, with its lines as formulas, from its second line on.

- **Enter**: Draws what you typed and opens another entry right below.

- **Shift+Enter**: Another line in the same block (another equation).

- **Esc**: Discards what you are typing.

- **Enter on an empty entry**: Finishes. Changing tool also finishes, and draws what you typed.

- **Tap elsewhere**: Draws what you typed and moves the entry there.

- **`"` or a space at the start**: Plain text instead of an equation (the `“` quotes of the iPad keyboard also work; the quote or the space is not saved). See "Plain text, formulas and literals".

- **`%` at the start**: **Script**: a function written as a program, with indentation. See [Programs](funciones.md#programs) in Functions.

  - **Signature.** The first line is the signature: `%suma2(n):`.
  - **Body.** Below, indented: `s:0` assigns a local variable. `for i in 1..n:`, `while condición:` and `if c:` / `elif c:` / `else:` open a block with more indentation. `g(x): …` defines a local function, which sees the script's parameters and variables (with the value they have when it is called). `#` comments.
  - **Control.** `break` leaves the for or while, `continue` moves on to the next turn and `return x` ends with the value x. If there is no `return`, the last line is the value.
  - **Keys.** Enter keeps the indentation (and increases it after `:`), Tab indents and Shift+Enter draws the script.
  - **How it looks.** It is drawn collapsed, as a box with its name. The **Show the code** checkbox in its properties expands it: the indentation and the program's words stay as code and each expression is drawn as a formula (`s:s+i^2` looks like "s := s + i²", with subscripts, fractions and derivative notation), so you can read and review it as on paper. When you edit it, you see it as it was written.
  - **Errors.** Errors tell you their line.

- **`%` alone**: **Block**: a script without a signature. The first line is just `%`, or `% # …` with a comment. It runs at its place in the reading order, like a Python script.

  - **Variables.** What it assigns becomes a drawing variable: `m_(j,k):…` creates the variable `m`, and a `g(x): …` is a drawing function. A variable that already had a value keeps it: a second block with `B_(n+1):…` adds to the `B` of the first one.
  - **Description.** If the first line is `% # Descripción`, the block is drawn collapsed with that description instead of the list of its variables and functions (useful with many definitions). With just `%` on the first line, a `#` below is one more comment and the block lists its names, as always.
  - **Functions.** A block can be just a set of functions, each with its body below (indented), which see each other: `f(x):` and below `y:x+1` and `y*2`. What a function's body assigns is local to it: it does not become a drawing variable.
  - **Subscripts.** The subscript in parentheses is a position (also with drawing variables: `f_(n)`). Without parentheses, `f_n` is another variable, unless `n` is a `for` counter. The `for` counters stay inside.
  - **Formulas.** If it cannot be done with numbers (it differentiates a formula `f::…` or uses `x_k` as a symbol), each variable stays as a formula: `m==` gives it exact and `m=` calculates it with the values at that point.
  - **How it looks.** It is drawn collapsed with the names it creates (`▸ m`).

- **Suggestions (`ƒx` button or Ctrl+Space)**: A list under the cursor with what exists **at that place on the page**. What is defined further down does not appear, because it does not exist there yet.

  - **What it includes.** Variables and functions defined earlier, dimensions, libraries inserted earlier (after `UF.`, their public names) and the functions of A-CAD.
  - **How it searches.** It does not distinguish upper case (`kt` finds `Kt_(C2)`) and the letters in order are enough (`csu` finds `C_(surf)`).
  - **Detail.** Next to it you see the detail: the drawn definition, the value at that place, or the help and an example. The help of a script is the `#` lines that follow its signature.
  - **Keys.** With the list open, Enter or Tab accept, the arrows choose and Esc closes it without deleting what you typed.
  - **Signature.** While you type the values of a function, a pill above the entry shows its signature with the current argument highlighted.
  - **In scripts.** In the **Text** field of a script's properties, the list adds the script's own names (parameters, variables, `for` counters and local functions) and the words `for`, `while`, `if`, `elif`, `else`, `return`, `break` and `continue`. Enter or Tab accepts (it does not indent); Esc closes it without closing the window; the field's `ƒx` button opens it on demand. It does not suggest in the signature, in comments or in strings.
  - **Find in a script.** In that same field, `Ctrl+F` or the `⌕` button opens a bar to find (with `Aa` to match case and `ab|` for whole word: `x` does not match inside `max`, `x_1` or `JC_{DN}`) and replace (this match or all). Matches are highlighted; Enter goes to the next and Shift+Enter to the previous. It searches the text as written, without regular expressions, only inside that script: to change a variable across the whole drawing, use **Rename variable**. The field also draws a vertical guide for each indentation level.
  - **Mode.** In **Settings → Suggestions while typing** you choose: automatic (they appear after 2 letters; the default on the PC and the iPad) or on request (the default on the phone).

- **Blue badge**: Next to the corner of the entry: `α` is an equation, `A` is plain text and `{}` a script.

- **`[`, `(`, `{`, `$`, `<`, `` ` ``**: **They close themselves**: the closing character appears and the cursor stays in the middle (`[|]`). It also works in the Text field of the properties.

  - **Closing.** Typing the closing character when it is already ahead only moves forward. Deleting in an empty pair deletes both. With selected text, it wraps it.
  - **Dollars.** `$` inside `$|$` gives `$$|$$`.
  - **When not.** They do not close before a letter or a number, nor `<` inside a formula (it is "less than"), nor the `$` or `` ` `` that close something already open.

- **`\` and a letter, or Ctrl+G**: **Greek letters** without a Greek keyboard. `\a` becomes α when you type the letter (Backspace right after leaves `\a`). Ctrl+G converts the letter before the cursor (again, it reverses it) or everything selected. On the Mac it is also Ctrl, not Cmd.

  - **Lower case.** `a` α, `b` β, `c` χ, `d` δ, `e` ε, `f` φ, `g` γ, `h` η, `i` ι, `j` ϕ, `k` κ, `l` λ, `m` μ, `n` ν, `p` π, `q` θ, `r` ρ, `s` σ, `t` τ, `u` υ, `v` ϖ, `w` ω, `x` ξ, `y` ψ, `z` ζ.
  - **Upper case.** `D` Δ, `F` Φ, `G` Γ, `J` ϑ, `L` Λ, `P` Π, `Q` Θ, `S` Σ, `V` ς, `W` Ω, `X` Ξ, `Y` Ψ.
  - **Not converted.** The capital letters that look the same as a Latin one (Α, Β, Ε…) and ο are not converted.
  - **Symbols and names.** If the next letter can start a symbol or the name of a Greek letter (`\in`, `\to`, `\al`…), it goes back to `\i` and the word is written as is. When you finish it, a symbol stays (`\in` is drawn ∈), the name of a Greek letter becomes the letter (`\alpha` α) and anything else is the Greek letter plus the rest, as before (`\an` αn).

## Assign and show values

Each line of an equation is a statement. The value updates by itself when the drawing changes.

- **`x:valor`**: Assigns to **x** the value of an expression. `x:=valor` is drawn, just as you typed it. Example: `x:2*3`. What you see: `x:=2*3`.

- **`x:=valor`**: The same, typing `:=`. Example: `k:=4`. What you see: `k:=4`.

- **`[a, b, c]:[1, 2, 3]`**: **Multiple assignment**: each name takes, in order, one element of the vector on the right (a row or a column, or any expression that gives a vector). It is drawn as you write it. Both sides must have the same number of elements. The expression is calculated once, with what the variables were worth before: `[a, b]:[b, a]` swaps them. With `=` at the end, it also shows the vector. It also works inside a script (`%`). Values can mix text and numbers: `[n, k]:["x", 3]`. Example: `[a, b]:[1, 2]`. What you see: `[a, b]:=[1, 2]`.

- **`expr=`**: A **=** at the end of the line shows the value, with up to 3 decimals. From 1e6 on, the value is shown in scientific notation (`2.569e6`, with 4 significant digits). The threshold is changed in **Settings → Scientific notation from**. Example: `2/3=`. What you see: `2/3=0.667`.

- **`x:expr=`**: Assigns and shows the value on the same line.

  Example:

  ```
  x:2*3=
  y:x+1=
  ```

  What you see:

  ```
  x:=2*3=6
  y:=x+1=7
  ```

- **`expr==`**: Two **=** at the end: the **symbolic** result, a formula instead of a number; it is drawn with **≡**. Derivatives, integrals, isolating, expanding and factoring: see [Symbolic calculation](funciones.md#symbolic-calculation) in Functions and operators. Example: `(x^2-1)/(x-1)==`. What you see: `(x^2-1)/(x-1)-=x+1`.

- **`f::expr`**: Two **:** make a **symbolic** assignment: f is the formula (its letters are symbols), not a number. It is drawn **f :≡ expr**. It is used without parentheses: `deriv(f; x)==` differentiates the formula, and `f=` calculates it with the values at that point. With `f::expr==` it is simplified first and the formula becomes the result.

  Example:

  ```
  f::x^2*y
  deriv(f; x)==
  ```

  What you see:

  ```
  f:-=x^2*y
  (d)/(dx)\ f-=2*x*y
  ```

- **Scientific notation**: `2.5e6` is 2.5·10⁶ and `3e-4` is 0.0003 (also with `E`). A very small number is shown with 4 significant figures instead of 0.

  Example:

  ```
  p:2.5e6
  q:3e-4=
  ```

  What you see:

  ```
  p:=2.5e6
  q:=3e-4=0.0003
  ```

- **`x:valor'unidad`**: **Unit**: the value is in that unit. Units are converted and propagated: `F*2` stays in N. If the value already has units, this only says in which unit to show it.

  Available units:

  - **SI with prefixes.** m, g, s, A, K, mol, N, Pa, J, W, V, Ω, Hz, L, bar. The prefixes are k, M, G, c, m, µ, n...
  - **Other common ones.** min, h, rpm, atm, psi (with a prefix, such as kpsi), ksi, kgf, lbf, kip, in, ft, lb, hp, gal, deg, rad, %.

  Example:

  ```
  F:250'N
  F=
  F*2=
  ```

  What you see:

  ```
  F:=250 N
  F=250 N
  F*2=500 N
  ```

- **`x:expr'unidad=`**: With `=` the calculated value is shown in that unit. Example: `a:2*3'm/s^2=`. What you see: `a:=2*3=6 m/s²`.

- **`valor'unidad`**: Units inside an expression. A compound unit goes in parentheses: `3'(m/s)`.

  Example:

  ```
  L:2'm+30'cm
  L=
  ```

  What you see:

  ```
  L:=2 m+30 cm
  L=2.3 m
  ```

- **`expr='unidad`**: Shows the value in the requested unit (of the same magnitude; otherwise ⚠).

  Example:

  ```
  F:2'kN
  F='N
  ```

  What you see:

  ```
  F:=2 kN
  F=2000 N
  ```

- **Automatic unit**: With no unit requested, the result comes out in the unit of a text variable in the expression, or in the usual one of the document's unit system (**Settings → Units**):

  - **SI.** mm or m, mm² or m², N or kN, N·mm, N·m or kN·m, MPa.
  - **Imperial.** in or ft, in² or ft², lbf or kip, lbf·in, kip·in or kip·ft, psi or ksi.

  It changes to the larger unit when the number reaches 1000, and in it the value stays at 1 or more (3200 mm is 3.2 m; 1963.5 mm² stays in mm²). A dimension with a unit does not decide the unit of the result: D2 of "126 in" gives `D2=3,2004 m` in the SI. Moment and energy are shown as moment (N·m); `='J` asks for joules.

  Example:

  ```
  F:5000'N
  A:2'cm^2
  F/A=
  ```

  What you see:

  ```
  F:=5000 N
  A:=2 cm²
  F/A=25 MPa
  ```

- **Units that do not match**: Adding, subtracting or comparing different quantities gives ⚠, just like adding a number without units to one with units.

  - **The exception is 0.** It is valid with any unit (0 m = 0 kN). That is why `x>0` with x in in, `x+0` or `[0, x]` work, and a function such as `if(x>a; x-a; 0)` works with or without units.
  - **Functions.** Functions (sin, ln...) require numbers without units. sqrt, abs and round keep the units.

  Example: `2'N+3=`. What you see: `2 N+3=⚠`.

- **Angle with unit**: `deg`, `°` and `rad` make an angle. In a dimension, a length with units is converted to mm. Example: `sin(30'deg)=`. What you see: `sin(30 deg)=0.5`.

- **`x:a..b;n`**: Range of n values from a to b, in a column vector.

  - **Separator.** With a decimal point it can also be written `x:a..b,n`. With a decimal comma it is always written with `;`.
  - **In an expression.** Inside an expression (or a graph) the range goes in parentheses: `(1..10,10)^T`, `(0..0.5..2)`.

  Example: `x:1..5;5`. What you see: `x:=[1; 2; 3; 4; 5]`.

- **`x:a..paso..b`**: Range with a step. To make it go down, the step is negative: `x:n-1..-1..1` gives n-1, n-2, …, 1. Without a step, `n-1..1` only goes up and does not say how many values there are. Example: `x:0..0.5..2`. What you see: `x:=[0; 0.5; 1; 1.5; 2]`.

- **Vector with units**: One unit for all the elements: `[1,2,3]'mm`, `[1'm, 20'cm]` or a range `0..10;5'mm`. All are shown in the same unit, and a graph uses them in that unit (the legend says so). Mixing magnitudes in a vector gives ⚠.

  Example:

  ```
  v:[1,2,3]'mm
  v*2=
  sum(v)=
  ```

  What you see:

  ```
  v:=[1, 2, 3] mm
  v*2=[2, 4, 6] mm
  sum(v)=6 mm
  ```

- **Your own units**: A line `cantidad:cantidad` with exactly one new unit, on either side, defines that unit: `1'vuelta:2π'rad`, `1.70'm:1'persona`. For a new quantity that does not mix with any other, write the same unit on both sides: `1'persona:'persona`.

  - **Scope.** It is valid in the whole drawing, wherever it is: it does not follow the reading order.
  - **Name.** It has letters, _ and numbers, not starting with a number, and has no prefixes.
  - **Limit.** It cannot redefine a unit that already exists, with or without a prefix: `1'in:30'mm` or `1'mm:'mm` give ⚠. Defining the same unit twice also gives ⚠.
  - **Type.** Only proportional units, without an offset zero: °C and °F do not work.

  Example:

  ```
  1'vuelta:2π'rad
  a:0.25'vuelta
  a='deg
  ```

  What you see:

  ```
  1'vuelta:2π'rad
  a:=0.25 vuelta
  a=90 deg
  ```

- **Temperature**: K and °R are absolute temperatures, and also work for a difference. `°C` and `°F` (or `degC` and `degF`, without the symbol) carry their zero: `30'K` in °C is -243.15, not 30.

  - **Default unit.** A temperature with no unit requested comes out in K (°R in the imperial system).
  - **Operations.** Subtracting two temperatures gives a difference. Multiplying or dividing a temperature in °C or °F, or adding two, gives ⚠. For the number in °C write `(T-0'°C)/1'K`.
  - **Compound units.** Inside a compound unit (`W/(m^2*K)`) the degree is only a size.

  Example:

  ```
  T:30'K
  T='°C
  ```

  What you see:

  ```
  T:=30 K
  T=-243.15 °C
  ```

- **Matrix editor**: With a **double tap** (or double click) on a matrix in the text, its editor opens in the **Properties**: a grid with the row and column numbers. Each cell is the text of the element: a number, an expression such as `sin(π/4)` or a string.

  - **Empty cells.** They look shaded and light up when they have data. An empty cell stays in the matrix as `0`, so you can calculate with it. The **Empty cells as empty text** checkbox leaves it as the empty string `""`. It is a drawing option, and it also applies to positions that were not defined when assigning an element (`v_k:valor` beyond the end or in a vector that did not exist).
  - **Rows and columns.** Large **+** signs at the edges of the active cell's row and column add rows and columns. Tapping the **number** of a row or column opens a menu to insert or delete.
  - **Keyboard and pasting.** Enter moves down to the cell below. You can paste a table from a spreadsheet (columns separated with a tab).
  - **Text field.** If the text is just the matrix, the "Text" field is not shown. The text is rewritten, aligned, when no cell has problems and the drawing allows it. If not, it is left unapplied and the grid says why.

- **Angles**: They depend on **Settings → Angles in**.

  - **Degrees** (older drawings): a value with π is an angle in radians and one without π is a plain number. `sin(30)` is in degrees.
  - **Radians** (new drawings): everything is in radians: `sin(π/6)=0.5`.

  The example is in a drawing in degrees.

  Example:

  ```
  a:30
  sin(a)=
  ```

  What you see:

  ```
  a:=30
  sin(a)=0.5
  ```

- **Decimal separator**: It depends on **Settings → Decimal separator**.

  - **Point** (`1.5`): the arguments of a function go with a comma, `max(2.5, 3)`. In a matrix, the elements go with a comma and the rows with `;`: `[1, 2; 3, 4]`.
  - **Comma** (`1,5`): the arguments go with `;`, `max(2,5; 3)`. In a matrix, the elements go with `;` and the rows with `|`: `[1; 2 | 3; 4]`. The indices too, `A_(1;2)`, and the ranges, `x:0,5..2;10` (with a point: `x:0.5..2,10`).

  When you change it, the formulas the drawing already has are rewritten. Every drawing has a separator; the default is the point. An older drawing without one switches to the point when opened, and its formulas are rewritten (the app tells you).

- **`...`**: **Continues on the next line**, as in Python: `...` at the end of a line and, if you want, at the start of the next one. The two lines are a single statement and are drawn like that, split. Useful for an equation that runs past the page margin.

  Example:

  ```
  F:1+2+...
  ...3=
  ```

  What you see:

  ```
  F:=1+2+...
  ...3=6
  ```

- **`(` or `[` open**: **Continues without** `...` while a parenthesis or a bracket is open (also as in Python): the indentation does not count and it looks as if it were on a single line. Useful for writing a matrix or a `solve([ecuaciones], [incógnitas])` in columns, with one equation per line. The text is saved as you typed it.

  Example:

  ```
  A:[
    1, 2;
    3, 4
  ]
  A=
  ```

  What you see:

  ```
  A:=[1, 2; 3, 4]
  A=[1, 2; 3, 4]
  ```

- **Error**: If the expression cannot be calculated, ⚠ appears instead of the value. Example: `1/0=`. What you see: `1/0=⚠`.

- **Complex numbers**: A complex result is shown as `3+4j` (`j` is the imaginary unit; see [Complex numbers](funciones.md#complex-numbers) in Functions). The root of a negative number is a complex number. Example: `sqrt(-4)=`. What you see: `sqrt(-4)=2j`.

* **One statement per line**: whatever is left over on the line is marked with ⚠ (`x:2  y:3`). To put two, use Shift+Enter.
* It is not an output if the line ends in `==`, `<=`, `>=`, `!=` or `:=`: there the **=** is part of the operator.
* An assigned vector or matrix already shows its value: in `v:1..3;3=` the final **=** adds nothing.
* An output can read dimensions (including read-only ones and the magnitudes of vectors), variables, and the functions and constants of "Functions and operators". An angle dimension is worth its measure in radians.
* While editing you see `expr=`; the drawing and the exports (SVG, DXF) show `expr=valor`. The magnitude of a vector shows only the value.

## Plain text, formulas and literals

A text that starts with `"` (or with a space) is drawn as is, except what goes between dollar signs, which is mathematical and calculates just like an equation.

- **`$…$`**: Inline formula, within the text. Example: `"Vale $2*3=$ mm`. What you see: `Vale 2*3=6 mm`.

- **`$$…$$`**: Block formula: each line inside is an equation, centered and at full size.

- **`` `…` ``**: **Literal**: it is drawn but never calculated or read as an assignment or output. Without the quotes, `f:\RR->\RR` would be an assignment.

  Example:

  ```
  `f:\RR->\RR`
  `x =` 3
  ```

  What you see:

  ```
  f:\RR->\RR
  x = 3
  ```

- **`` `… `` unclosed**: It is marked with ⚠. Example: `` `abierto ``. What you see: `` `abierto ⚠ ``.

- **`\$`**: A dollar sign that does not open a formula.

- **Lone `$`**: It is not a formula: `$5 y $6` is drawn as is. An unclosed `$$` too, with ⚠.

## Markdown in plain text

In a plain text (one that starts with `"` or a space), whatever is outside the formulas accepts Markdown. The marks do not cross a formula: `**a $x$ b**` is not bold; write `**a** $x$ **b**`.

- **`**negrita**`, `__negrita__`**: **Bold**.

- **`*cursiva*`, `_cursiva_`**: *Italic*. The `_` inside a word does not count (`mi_archivo`).

- **`***ambas***`**: <b>*Bold and italic*</b>.

- **`~~tachado~~`**: Strikethrough.

- **`` `código` ``**: Monospaced font. In an equation, on the other hand, backticks make a literal.

- **`# `, `## `, `### `, `#### `, `##### `, `###### ` at the start of the line**: Heading, in bold and larger (1.6, 1.35, 1.15, 1.05, 1 and 0.9 times the text height).

- **A line and `===` below it**: Also a level 1 heading. On the other hand, `---` below a text is always a rule, not a heading.

- **`- `, `* `, `+ ` at the start of the line**: Bullet. Two spaces before for each level of indentation.

- **`- [ ] `, `- [x] ` at the start of the line**: Task: ☐ pending, ☑ done.

- **`1. `, `1) ` at the start of the line**: Numbered list (the number is drawn just as it is typed).

- **`> ` at the start of the line**: Quote, with a line on the left; `>> ` is a quote inside another.

- **`> [!note] Título`**: **Callout**, with the line and the title in color; the `> ` lines that follow are its body. Without a title the type is shown: `note`, `info`, `tip`, `important`, `warning`, `caution`, `danger`, `example`, `question`, `success`, `quote`…

- **`---` alone on the line**: Horizontal rule the width of the text (`***` and `___` also work).

- **`` ``` `` before and after**: **Code block**: monospaced, in a box, with no Markdown or formulas inside (`~~~` also works). Four spaces at the start of the lines, after a blank line, do the same.

- **`| a | b |` and below it `|---|:-:|`**: **Table**: the first row is the header (in bold); the second gives the alignment of each column (`:--` left, `:-:` center, `--:` right). Cells accept formulas; `\|` is a bar inside a cell.

- **`[texto](url)`**: Link, in blue and underlined. It can also be written `[texto][ref]` with `[ref]: url` on another line (that line is not drawn), and `<https://…>` or `<correo@dominio>`.

  To open it: one tap selects the text and shows above it a pill with the real destination of each link. Tap the pill, or the link with the text already selected. Ctrl or Cmd + click opens it right away. Dragging still moves the text and a double tap opens its properties.

- **`[texto](https://…)`, `(mailto:…)`, `(tel:…)`**: Web page (in another tab), email or call. `www.algo.com` is taken as `https://`. `javascript:`, `data:` and other destinations are not opened: the pill shows them struck through.

- **`[texto](#graficas)`**: A place in the drawing: the view goes to it and selects it. The title of a text works (`## Gráficas !!!` is reached with `#graficas`, without accents, capitals, spaces or signs), the first line of a text or the identifier of an element (`#t17`, `#g94`, `#p5`).

- **`[texto](cicloide.json)`**: Another drawing from the configured GitHub repository (File → GitHub), with the path relative to its folder (`sub/a.json`, `../otra/b.json`, `/raiz.json` from the root). It asks first, because unsaved work is lost. With `#lugar` at the end (`cicloide.json#rueda`), it also goes to that place.

- **`![texto](imagen.png)`**: Image: the drawing does not load images, it shows ▣ and its alternative text.

- **`![Línea](icon:line)`**: **Icon of an app tool**, inside the line, at the height of the letter and in the color of the text. The names are in the help, section "Icons in texts" (tap a row to copy it). If the name does not exist it looks like an image: ▣ and the alternative text.

- **`texto[^1]` y `[^1]: la nota`**: **Footnote**: the call mark goes in superscript, numbered in order, and the notes are gathered at the end of the text in smaller type.

- **`<!-- … -->`**: Comment: not drawn (can span several lines).

- **`\*`**: Leaves the sign as is (works with any punctuation sign): `\*`, `\_`, `\#`, `\[`… A `*` between spaces (`2 * 3`) is already left as is, but `2*3*4` puts the 3 in italics.

- **Line breaks**: Each line break is a line break, with or without the page. Unlike Markdown, consecutive lines are not joined.

  - **With the page.** With the page (Settings → Page), a line that does not fit is split at the margin. The left margin is a hard limit: a horizontal text does not start to its left nor can be dragged beyond it (graphics can cross it).
  - **Trailing backslash.** A `\` at the end of a line is not drawn.

## Math notation (AsciiMath)

Formulas follow the syntax of [asciimath.org](https://asciimath.org/). They are drawn with fractions, roots, subscripts and mathematical symbols, and they rotate and export (SVG, DXF) like any text. Parentheses grow with what they enclose.

- **`a/b`**: Fraction (the parentheses around a and b are not shown).

- **`x^2`, `x_1`**: Superscript and subscript.

- **`sqrt(x)`, `root 3 x`**: Roots.

- **`alpha`, `beta`, `pi`, `Delta`…**: Greek letters.

- **`\sum_(i=1)^n`, `\prod`, `\int_0^1`, `\lim_(x->0)`**: Sum, product, integral and limit (with `\`; `sum(v)` without it is the calculation function).

- **`sin`, `cos`, `ln`, `mean`, `cumsum`…**: Function names (those of AsciiMath and those of the calculation), in upright type.

- **`<=`, `>=`, `!=`, `->`, `=>`, `+-`, `-:`, `!in`**: ≤ ≥ ≠ → ⇒ ± ÷ ∉ (typed with signs, without `\`).

- **`\in`, `\to`, `\angle`, `\xx`, `\oo`, `\ll`, `\ne`, `\le`, `\AA`, `\RR`…**: **Named symbols**: ∈ → ∠ × ∞ ≪ ≠ ≤ ∀ ℝ. They have `\` in front, as in LaTeX. Without it they are letters: `total`, `line` and `gain` have no → or ∈ inside. When you type `\in`, the `\i` does not become ι: the editor waits to see whether a symbol follows.

  They are for **drawing**. In a formula, only `\cdot`, `\times`, `\det` and the logical operators (`\and` `\or` `\not` `\xor`) are calculated.

  For anything else write the operator (`<=` `>=` `!=` `*` `/`) or its character (`≤` `≥` `≠` `≈` `×` `÷`). `\le`, `\ne`, `\xx` or `\div` are displayed, but give "Invalid character" when calculated.

- **`abs(x)`, `floor(x)`, `ceil(x)`, `norm(x)`, `\det(A)`**: Absolute value, floor, ceiling, norm and determinant, with their bars. `\det(A)` is drawn with A between vertical bars (with a written matrix, the matrix between bars) and calculates the same as `det(A)`, which is drawn "det(A)".

- **`\hat x`, `\bar x`, `\vec v`, `\tilde`, `\dot`, `\ddot`, `\ul`, `\cancel`, `\overarc`**: Accents, underline and strikethrough.

- **`[a, b; c, d]`, `[a; b]`, `[[a,b],[c,d]]`, `((a),(b))`**: Matrices and column vectors drawn (not calculated). Inside brackets, `;` separates rows and `,` columns.

- **`[[a,b,|,c],[d,e,|,f]]`**: Augmented matrix.

- **`{(2x,+,y,=,3),(x,-,y,=,1):}`**: System of equations.

- **`\ubrace(…)_("texto")`, `\obrace`, `\overset(x)(=)`, `\underset`**: Braces and signs with something above or below.

- **`color(red)(x)`**: Color.

- **`\bb`, `\bbb`, `\cc`, `\tt`, `\fr`, `\sf`**: Fonts: bold, blackboard, calligraphic, typewriter, fraktur, sans-serif.

- **`"texto"`, `text(hola)`**: Upright text inside the formula.

- **`dy/dx`, `f'(x)`**: Derivatives.

* Unlike AsciiMath, without `\` a word is only converted if it is **entirely** a Greek letter, a function, `if`/`and`/`or` or `sqrt`, `abs`, `norm`, `floor`, `ceil`, `root`, `frac`, `text`, `color`. Otherwise it is drawn letter by letter: `pi r` is π r, but `pir` is three letters, and so is `sinx` (write `sin x` or `sin(x)`).
* There is no alignment by **=** between lines yet.

## Variable names

They follow the rules for Dimension names: letters, numbers and _, starting with a letter.

- **`masa_{total}`, `σ_{max}`**: Name with a **subscript in braces**: it is **always** part of the name (the variable "mass sub total"), never a position. The subscript can be free text without parentheses or braces. It is drawn with the subscript in upright type.

  The position is the one in parentheses (or with nothing, with an integer): `x_(2)` and `x_2` are element 2 of the vector x, and `x_{2}` is another variable, which is never confused with the element.

  Example:

  ```
  total:2
  masa:[10;20;30]
  masa_{total}:5
  masa_{total}=
  masa_(total)=
  ```

  What you see:

  ```
  total:=2
  masa:=[10; 20; 30]
  masa_{total}:=5
  masa_{total}=5
  masa_(total)=20
  ```

- **`masa_(total):3`**: With parentheses it is the **position**: what is inside must be a number or a numeric variable with a value. If "total" is not a variable, it gives a warning asking you to write `masa_{total}`. Earlier drawings that used `nombre_(texto)` as a name are updated on their own when opened (except libraries).

- **`Se'`**: Name with a **prime** at the end (`Se'`, `Se''`, `σ'_(a)`, and functions such as `f'(x)`).

  - **Prime or unit.** The apostrophe is a prime if what follows cannot start a unit (`Se'=`, `Se'*2`). Attached to a unit it is still a unit: `x'm` is x in meters.
  - **Derivative.** If `f` is a function of yours and you did not define `f'`, `f'(x)` is its **derivative** (see Functions, Symbolic calculation). Also if the name inside is the name of a unit: `f'(m)` is the derivative at `m`. To give a value in a unit, the quote goes after the parenthesis: `f(3)'(mm)`.

  Example:

  ```
  Se':210'MPa
  Se'*2=
  ```

  What you see:

  ```
  Se':=210 MPa
  Se'*2=420 MPa
  ```

- **Greek letters**: They are typed with the letter or with its AsciiMath name, and it is the **same variable**: `beta` is `β`, `Delta_1` is `Δ_1` (`phi` is ϕ and `varphi` is φ, as they are drawn). `pi` is still the constant. To type the letter: `\` and the letter (`\b` → β) or Ctrl+G (see [Write a text](07-texto-y-calculo.md#write-a-text-t)).

  Example:

  ```
  beta:2
  β*3=
  ```

  What you see:

  ```
  β:=2
  β*3=6
  ```

- **Reserved**: A name cannot be a program function or constant (`sin`, `pi`…) or match the name of a Dimension. `j` is the imaginary unit. `t`, `α`, `θ`, `ω` (also written `alpha`, `theta`, `omega`) are free names, like `x` and `y`; in an actuator and in a graph that simulates, `t` is always time (it takes precedence over a `t` from the texts). Example: `sin:2`. What you see: `sin:=2 ⚠`.

* A text with an invalid name, or that uses a variable that does not exist yet, is rejected when you write it ("undone"). If it arrives some other way (when pasting a text, for example), that definition is left with ⚠ and the variable undefined from there on.
* Names update on their own if you rename a Dimension that they use.

## Reading order

The page is read **from top to bottom** and, within the same row, **from left to right**: inside a text, line by line; texts, by their top left corner. A variable has the value of the **last definition read before it**.

- **Redefine**: A variable can change value further down.

  Example:

  ```
  k:1
  k=
  k:2
  k=
  ```

  What you see:

  ```
  k:=1
  k=1
  k:=2
  k=2
  ```

- **Using itself**: A redefinition can read the previous value.

  Example:

  ```
  n:1
  n:n+1
  n=
  ```

  What you see:

  ```
  n:=1
  n:=n+1
  n=2
  ```

- **Clear: `clear()`**: `clear(k)=` deletes the text variable k from that point in the reading order: further down or further to the right it no longer exists, unless it is defined again.

  - **Several.** `clear(a, b)=` deletes several (with a decimal comma, `clear(a; b)=`). `clear(all)=` deletes all the variables and functions of the texts defined earlier.
  - **Result.** It shows 1 if all the ones it names existed there, and 0 if some did not. The ones that existed are deleted anyway.
  - **Dimensions and measurements.** It also deletes a **dimension** or a **drawing measurement** (`clear(D1)=`, `clear(l3.len)=`). From that point they are no longer read: a formula or an output that reads them further down gives ⚠. They still govern the drawing, and the name becomes free for a text variable (`D1:7`).
  - **Same name.** If there is a text variable with the name of a dimension, the first `clear` deletes the variable and another one after it deletes the dimension. A deleted dimension is not read again further down. If the text variable had the same name as a dimension, when it is deleted the name stays empty (⚠) until the place on the page where the dimension's label is: from there on the dimension holds.
  - **Everything.** `clear(all)=` (or `clear()=`) deletes **everything**: text variables and functions, dimensions and drawing measurements. It is reversible by position: if something breaks further down, remove the `clear(all)` and delete only what corresponds.
  - **Timeline.** The page works like a timeline: `clear` deletes what exists up to that point, and a dimension whose label is further down holds again from its label. Drawing measurements (`l3.len`, `p1.x`) have no place on the page: once deleted, they do not come back.
  - **What it is for.** To close the scope of a variable, such as a scale eF: a dimension or a vector that reads it further down gives ⚠ instead of using an old value.
  - **Names.** `clear` and `all` cannot be used as names.

  Example:

  ```
  k:1
  clear(k)=
  k=
  ```

  What you see:

  ```
  k:=1
  clear(k)=1
  k=⚠
  ```

- **System in columns: `solve([…], […])`**: The same solution with two vectors: `solve([ec1; ec2; ec3], [x; y; z])=`. One holds the equations and the other the names of the unknowns, each in a column. It is useful when the system is large and does not fit on one line of the page.

  The answer is a column vector `[x=…; y=…; z=…]`. With a decimal comma, the rows are separated with `|` and the two vectors with `;`: `solve([ec1 | ec2]; [x | y])=`. The same rules as in "Solve" apply (initial value, units, goals on the drawing).

  The symbolic solve accepts the same form: `solve([ec1; ec2; ec3], [x; y; z])==` gives `[x==…; y==…; z==…]`: the answer has the same format as the unknowns.

  Example:

  ```
  x:1
  y:1
  solve([x+y==3; x-y==1], [x; y])=
  ```

  What you see:

  ```
  x:=1
  y:=1
  solve([x+y==3; x-y==1], [x; y])=[x=2; y=1]
  ```

- **Solve: `solve()`**: `solve(ec1; ec2; x; y)=` solves a system of equations. The expressions with `==` are the equations and the loose names are the unknowns. At least as many equations as unknowns are needed. For a single equation inside a formula there is `fzero(ecuación; x; inicial)`.

  - **Initial value.** Each unknown must be defined earlier with its **initial value**, which fixes its unit (`x:1'm`). From that point in the reading order it holds the solution, and the output shows it.
  - **Method.** It is solved numerically from the initial values. With several solutions it gives the closest one. If it does not find one, it gives ⚠ and warns: try other initial values.
  - **Goals on the drawing.** If the unknowns are dimensions, the app moves those dimensions until the equations are satisfied. The equations can read drawing measurements (read-only dimensions, `l3.len`, `p1.x`) and text variables. With the height D5 of a fixed rectangle, `solve(D4*D5 == 1200'mm^2; D4)=` adjusts the width D4 so that the area is 1200 mm², also if you change D5 afterwards. The initial value is the one each dimension has, and the goal is met again with each change (when dragging, when editing another dimension).
  - **When to use them.** They are for what is not a measurement that can be constrained: an area, a product or a quotient of dimensions, a physical formula. If the goal is a distance or an angle of the drawing (a diagonal measuring 50 mm), it is better to make that a driving dimension: the geometric solver solves it directly and faster.
  - **Conditions.** The unknowns must move the drawing: neither read-only nor with a formula, and either all dimensions or all text variables. If there is no solution, the change is not made.
  - **Name.** `solve` cannot be used as a name.

  Example:

  ```
  x:1'm
  y:1'm
  solve(x^2+y^2==25'm^2; y==x+1'm; x; y)=
  x*y=
  ```

  What you see:

  ```
  x:=1 m
  y:=1 m
  solve(x^2+y^2==25 m^2; y==x+1 m; x; y)=x=3 m; y=4 m
  x*y=12 m²
  ```

- **Use before defining**: It does not exist yet: it warns that it "is defined further down or further right".

  Example:

  ```
  y=
  y:2
  ```

  What you see:

  ```
  y=⚠
  y:=2
  ```

- **Read Dimensions**: A definition can use the Dimensions and variables read before it, and is recalculated when they change. Example: `k:D1/2`.

* **Dimensions with a formula** (`D2 = k*2`) are read at the place of their **label**: if `k:1` is above the Dimension and `k:7` further down, `D2` is 2.
* Moving a text or a Dimension label (in Select) recalculates the Dimensions that read text variables.
* While simulating or dragging, the reading order of the Dimensions stays **frozen**: a label that crosses a text does not change its value or stop the simulation. When you release or finish, the normal order returns.
* If the text with the definition is deleted, the Dimensions that read it keep their value and lose the formula.

## Vectors and matrices

They are written in brackets: the comma separates the elements of a row, the semicolon starts another row, and decimals use a point. They are drawn with real brackets and without commas; here they are written with commas, as in "Functions and operators", where the full list of operations is.

- **`[1, 2; 3, 4]`**: Matrix. `[1, 2, 3]` is a row vector and `[1; 2; 3]` a column one.

  Example:

  ```
  A:[1,2;3,4]
  A=
  ```

  What you see:

  ```
  A:=[1, 2; 3, 4]
  A=[1, 2; 3, 4]
  ```

- **`[V; M]`, `[A, b]`**: **Block** matrix: the elements can be vectors or matrices already defined. `,` puts them side by side (same number of rows) and `;` one below the other (same number of columns). With two rows V and M, `[V; M]` is the system matrix.

  Example:

  ```
  V:[2,1]
  M:[1,3]
  F:[5;10]
  [V;M]^(-1)*F=
  ```

  What you see:

  ```
  V:=[2, 1]
  M:=[1, 3]
  F:=[5; 10]
  [V;M]^(-1)*F=[1; 3]
  ```

- **`x^T`**: Transpose: of a column vector, the row one.

  Example:

  ```
  x:1..3;3
  x^T=
  ```

  What you see:

  ```
  x:=[1; 2; 3]
  x^T=[1, 2, 3]
  ```

- **`v_i:valor`**: Defines position i of v, with i a variable that holds a number or a vector of positions (from 1).

  - **If v did not exist.** It is created as a **column vector** up to that position, and the others are 0 (or "" with the matrix editor's checkbox).
  - **If it existed.** It is assigned inside.
  - **Variable with that name.** If there is already a variable called that (v_i), it is that variable.

  Example:

  ```
  i:2
  k:4
  v_i:10
  v_k:20
  v=
  ```

  What you see:

  ```
  i:=2
  k:=4
  v_i:=10
  v_k:=20
  v=[0; 10; 0; 20]
  ```

- **`v_(2):valor`, `v_(m+1):valor`, `A_(2,3):valor`**: With parentheses it is **always the position**: it defines that position of v (or of the matrix A), as inside a program. If v did not exist, it is created.

  - **Indices.** What is inside are numbers or numeric variables with a value (`v_(2)`, `v_(m+1)`). If one does not exist, it warns. For a name with a text subscript, write `masa_{total}`.
  - **Without parentheses.** With digits it is the same: `v_2:valor` defines element 2 of v, just like `v_(2):valor` (also inside a program). Only if v is already a scalar or a function, v_2 is a separate variable.
  - **Differentiating.** You can differentiate with respect to an element: `deriv(f; x_1)`.

  Example:

  ```
  m:3
  v:[1;2;3]
  v_(m+1):9
  v=
  ```

  What you see:

  ```
  m:=3
  v:=[1; 2; 3]
  v_(m+1):=9
  v=[1; 2; 3; 9]
  ```

- **`σ^{2}`, `T_{a}^{max}`**: Name with a **superscript in braces**, with the same rule as the subscript: what is inside the braces is **text** and part of the name (the variable “sigma squared”), never a power. It is drawn with the superscript in upright type. It can stand alone (`σ^{2}`) or follow a subscript (`T_{a}^{max}`).

  The **power** is the usual one, without braces: `x^(2)` and `x^2` are x raised to 2, and `x^{2}` is another variable, never confused with the power (if it is not defined, the error says how to write the power).

  Example:

  ```
  sigma^{2}:4
  x:3
  sigma^{2}*x^(2)=
  ```

  What you see:

  ```
  σ^{2}:=4
  x:=3
  σ^{2}*x^(2)=36
  ```

- **`x_2`, `x_i`, `x_(i+1)`**: Element of a vector, counting from 1. When reading, `x_2` is element 2 of x if there is no variable called x_2, and `x_(2)` is the same: **x_(i) = x_i whenever i is a positive integer** (a number, or a variable that holds one).

  - **Symbolic.** With `==` they are the same symbol (`x_(1)-x_1==` gives 0). In a program, `x_(k)` and `x_k` with k a counter are `x_2`.
  - **Braces.** `x_{i}` is **always another name**, different from `x_i` and from `x_(i)` whatever i is worth, even though they are drawn the same (x₂).

  Example:

  ```
  x:1..3;3
  x_2=
  ```

  What you see:

  ```
  x:=[1; 2; 3]
  x_2=2
  ```

- **`B_n:matriz`**: An **object store**: a vector or a matrix stored whole in a single position, like SMath's nested matrices (`B_(n-1)` is the stored matrix and is operated on normally).

  - **Ranges.** Assigning to a range spreads the values, as always.
  - **Elements.** An element of what is stored is taken with parentheses: `(B_(2))_(1,2)`. A vector of strings or a matrix with text also fit.
  - **Querying.** The whole store is only queried (`size`, `rows`, `cols` or a position). Operating on it gives an error that says which cell stores a matrix.

  Example:

  ```
  B_(2):[1,2;3,4]
  B_(2)*2=
  size(B)=
  ```

  What you see:

  ```
  B_(2):=[1, 2; 3, 4]
  B_(2)*2=[2, 4; 6, 8]
  size(B)=[2, 1]
  ```

- **`A_(i,j)`**: Element of a matrix (row, column). With **a single index** in a matrix it counts by columns, like `find`: `A_(3)` is the third element going down the first column and then the second, and `A_(find(A > 3))` gives those values (in a row). So `M_(find(M == "[Vie]"))` returns the element that `find` found.

  Example:

  ```
  A:[1,2;3,4]
  A_(2,1)=
  ```

  What you see:

  ```
  A:=[1, 2; 3, 4]
  A_(2,1)=3
  ```

- **`A_(2..3,1)`, `A_(:,1..2)`, `A_(2..end,2)`**: A **part** of a matrix: a range of rows and columns (from lowest to highest, starting at 1). `end` is the last one in that direction: `A_(end,1)`. It also works on a vector (`v_(2..end)`) and on a vector of strings. The part is operated like any matrix, with its units.

  Example:

  ```
  A:[1,2,3;4,5,6;7,8,9]
  A_(2..3,1)=
  ```

  What you see:

  ```
  A:=[1, 2, 3; 4, 5, 6; 7, 8, 9]
  A_(2..3,1)=[4; 7]
  ```

- **`["Datos", "col1"; "fil1", 1]`**: A **matrix with cells of different types**: text and numbers (each number with its unit) in the same matrix. By convention, the first row and the first column hold the names. It is sliced like any matrix (`C_(2,2)`, `C_(2..4,2)`). If what is sliced is of a single type, it becomes a numeric matrix or a vector of strings again. Operating on a mixed matrix gives an error that says which cell is in the way.

  Example:

  ```
  C:["Datos","nota";"a",4.5;"b",3.5]
  C_(2..3,2)=
  ```

  What you see:

  ```
  C:=["“Datos”","“nota”";"“a”",4.5;"“b”",3.5]
  C_(2..3,2)=[4.5; 3.5]
  ```

- **`A_(2,:)`, `A_(:,2)`**: A whole row or column.

  Example:

  ```
  A:[1,2;3,4]
  A_(:,2)=
  ```

  What you see:

  ```
  A:=[1, 2; 3, 4]
  A_(:,2)=[2; 4]
  ```

- **`A^(-1)*b`**: Solve the system A·x = b.

  Example:

  ```
  A:[1,1;10,1]
  b:[-25;250]
  x:A^(-1)*b=
  ```

  What you see:

  ```
  A:=[1, 1; 10, 1]
  b:=[-25; 250]
  x:=A^(-1)*b=[30.556; -55.556]
  ```

* A range of more than 8 elements is abbreviated with "⋮".
* `*` is the matrix product: two column vectors give an error (use `.*` or `x^T*y`).
* A name that already exists as a variable (`x_1`, `k_(total)`) is that variable, not an index.
* A Dimension can read an element or a summary (`D1 = x_2`), but not a whole vector or matrix: it warns with a message. The same in Graphs.
* A matrix written over several lines of a `$$` block is split by lines: write it on a single line.

## Custom functions

- **`f(x):…`**: Defines a function. It is drawn `f(x):=…` and used in outputs, variables and Dimensions (`D1 = f(3)`).

  Example:

  ```
  f(x):x^2+1
  f(3)=
  ```

  What you see:

  ```
  f(x):=x^2+1
  f(3)=10
  ```

- **`g(a; b):…`**: Several parameters, separated by `;` or `,`.

  Example:

  ```
  g(a; b):a*b+1
  g(2; 5)=
  ```

  What you see:

  ```
  g(a; b):=a*b+1
  g(2; 5)=11
  ```

- **`if(c; a; b)`**: Recursion: only the chosen branch is calculated (up to 200 levels).

  Example:

  ```
  fact(n):if(n<=1; 1; n*fact(n-1))
  fact(5)=
  ```

  What you see:

  ```
  fact(n):=if(n<=1; 1; n*fact(n-1))
  fact(5)=120
  ```

- **`f(x):…=`**: Defines the function and shows `f(x)` right there, with the variables that have a value at that point (if a parameter is not a variable at that point, it shows nothing).

  Example:

  ```
  x:3
  f(x):x^2+1=
  ```

  What you see:

  ```
  x:=3
  f(x):=x^2+1=10
  ```

- **`f(l5)`**: A **drawing object** reaches a user function by its name (`f(l5)`, `f(a8)`, `f(k1)`), and `typeof(x)` says what it is. With `varargin` they arrive of any type.

  - **Points.** Its points are read by their role, the same ones the element tree shows: `o.a` and `o.b` on a line; `o.c` (center), `o.a` (start) and `o.b` (end) on an arc; `o.c` on a circle. Each point has `o.a.x` and `o.a.y`.
  - **Properties.** The element has its properties: `o.len`, `o.ang`, `o.r`.
  - **Spline.** A spline has `s.n` points, and `s_i` is the i-th.
  - **Contour.** A contour group has `k1.n` elements, and `k1_i` is the i-th (`k1_i.len`, or stored: `o:k1_i` and then `o.a.x`).
  - **Group.** A group (`g1`) has `g1.n` objects, and `g1_i` is the i-th. Its bounding box, and that of a contour, is `g1.xmin`, `g1.xmax`, `g1.ymin`, `g1.ymax`, `g1.w` (width) and `g1.h` (height).
  - **Text.** A text has `t3.x` and `t3.y`.
  - **Branches.** What a branch of an `if` does not use does not fail when read (`k.n` in one branch and `o.c.x` in another). It only fails if that branch runs with an object that does not have it.
  - **Careful.** `e` is Euler's constant: it cannot be used as a name.

  Example: `typeof(3)=`. What you see: `typeof(3)="“number”"`.

- **`f(a; varargin):…`**: Optional values: `varargin` (the last parameter) receives the leftover ones, of any type.

  - **Reading.** They are read with `varargin_1` or `varargin_(k)`.
  - **Counting.** `nargin` is how many values the function received. In any function it **also counts the fixed parameters**: with `f(a; varargin)`, `nargin-1` are those of `varargin`. With `if(nargin==1; …; …)` a default value is given.
  - **Points.** If what arrives is a **point of the drawing** (`p5`), its coordinates are read with `varargin_1.x` and `varargin_k.y`. It can also be stored in a name without an underscore, `q:varargin_1`, and read as `q.x`: a name with an underscore is an index and does not take ".x".

  Example:

  ```
  d(b; varargin):if(nargin==1; 2*b; b+varargin_1)
  d(5)=
  d(5; 1)=
  ```

  What you see:

  ```
  d(b; varargin):=if(nargin==1; 2*b; b+varargin_1)
  d(5)=10
  d(5; 1)=6
  ```

- **`suma(g; x):…`**: A **function as an argument**: its name is passed, without parentheses (`suma(h; 3)`), and inside it is called like any other (`g(x)`). It is only passed this way, as an argument of a user function.

  In a script's signature it is declared with its variable, `%bode(G(s)):`. Then the argument is an **expression of s**: `bode(H(s))` or `bode(10/(s+2))` (the bare name `bode(H)` is not valid). Inside, `G(w)` is that expression with s = w.

  Example:

  ```
  h(x):x^2
  suma(g; x):g(x)+1
  suma(h; 3)=
  ```

  What you see:

  ```
  h(x):=x^2
  suma(g; x):=g(x)+1
  suma(h; 3)=10
  ```

- **Outside variables**: It reads the variables that have a value where it is called, not where it was defined.

  Example:

  ```
  k:2
  f(x):x*k
  f(3)=
  k:5
  f(3)=
  ```

  What you see:

  ```
  k:=2
  f(x):=x*k
  f(3)=6
  k:=5
  f(3)=15
  ```

* Parameters have the value they are given (numbers, vectors or matrices) and hide variables with the same name.
* The names of the function and its parameters follow the rules for variables, and cannot be program functions (`sin`, `sum`…).

## Properties with "."

They are used in any formula: Dimensions, texts (`p12.x=`), actuators and Graphs. The measures they read update with the drawing.

- **`p12.x`, `p12.y`**: Coordinates of a point.

- **`l3.len` (`l3.L`), `l3.ang`**: Length of a line and its angle, in radians.

- **`c1.r`, `c1.d`, `c1.x`, `c1.y`**: Radius, diameter and center of a circle.

- **`a2.r`, `a2.x`, `a2.y`**: Radius and center of an arc.

- **`e1.x`, `e1.y`, `e1.ra`, `e1.rb`, `e1.ang`**: An ellipse: its center, its semi-axes (1 is the one of point a and 2 is given by the distance from b to axis 1; 1 is not always the major one) and the angle of axis 1, in radians. They also work on an ellipse that reaches an own function (`k.ra`) or is a member of a group (`k_i.rb`).

- **`e1.sweep`**: An elliptical arc: how much it sweeps from its start to its end counterclockwise, as the parametric angle of the ellipse (a full ellipse does not have it).

- **`k1.L` (`k1.len`), `k1.area`**: Perimeter of a contour group (the sum of its elements) and its area, which only exists if the elements form a closed chain.

- **`g1.n`, `g1.w`, `g1.h`, `g1.xmin`, `g1.xmax`, `g1.ymin`, `g1.ymax`**: A group: how many objects it has and its bounding box (width, height and extremes).

- **`ini.x`, `Brida.L`, `p_(fin).y`**: **By name**: a point, a line, a circle, an arc, an ellipse, a spline, a group or a contour is called in formulas by the name you give it in **Properties → Name**, just like by its id (`ini.x` is `p12.x`). It also reaches a user function by its name (`f(ini)`, `typeof(Brida)`).

  - **Form of the name.** It has letters and numbers, starts with a letter and can have a subscript (`iso_1`, `p_(ini)`).
  - **What it cannot be.** It cannot look like an id (`p12`), nor be repeated, nor be a dimension, a text variable or function, or a reserved word. The other way round too: defining a variable or function with the name of an element gives ⚠, and says which element already has the name. Nothing shares a name.
  - **Renaming.** When you change an element's name, the formulas that used it are updated (dimensions, texts, actuators and graphs). Programs with `%` are not changed automatically and the app warns. The local variables and parameters of a program do not count.
  - **Other names.** A group or contour with a name of another form (`Vista frontal`) is only used by the tree.
  - **Manual execution.** Each "Manual execution" names its group with the function it calls and a number (`ort2iso_1`, `ort2iso_2`; `script_1` if it draws directly).
  - **Copies.** A copy (paste, mirror, arrays) is a new object: it does not inherit the name and is seen by its id.
  - **Duplicates.** If two elements end up with the same name (only by editing the file by hand), neither can be called by it.

## Font and text format

- **Font**: It is chosen when creating the text or in its properties (double tap on the text): system, Helvetica/Arial, Times/Georgia, Courier/Menlo, Verdana, Palatino, Optima, Futura, American Typewriter and three handwriting fonts. If the device does not have one, a similar generic one is used.

- **Properties**: Everything about the text is changed with a **double tap** on it: content, color, font, height, angle, alignment with a line, *Readable* and insertion point. If other texts are selected, the change (except the content) also applies to them, and the height, angle, font, *Readable* and insertion point are kept for new texts.

- **Insertion point**: It is a real point: it can be dimensioned, fixed or related. Its place is chosen in the text box.

- **Angle and height**: Rotates and scales the text. **Align with** aligns it with a line (the angle becomes an offset); "None" releases it and keeps the orientation.

- ***Readable***: Rotates 180° a text that would end up upside down.

- **Rename variable**: In the **properties of a text** that defines variables, the **Rename variable** row changes the name of one of them **everywhere in the drawing at once**: its definitions and uses in texts and scripts, dimension formulas, actuators and graphs. Doing it text by text is not possible, because each step leaves a text with a name that no longer exists and is rejected. It is a single operation (undo reverts all of it). It understands indices (`v_(2)`, `T_(k)`) and multiple assignments; it does not change a function parameter (`g(l1):…`) or what a script creates inside its function, and it warns about those programs. For now only variables, not functions.

- **Show only the result**: It draws each `expr=` output as its value only, without the formula: a number, a table or a message. It also works for `x:expr=`: the value is drawn, not the definition (`k:3*2=` looks like "6"). A definition without `=` is drawn as before.

  - **Strings.** If the result is a string or a vector of strings, it comes out as normal text, one line per string and with its spaces, in the text's font. It is useful for a console or a board.
  - **Code.** A vector of strings that starts and ends with `` "```" `` is drawn as a code block, in the chosen font or monospaced if none was chosen.

- **Color and background**: The same swatches serve for the font or the background: it is chosen with **Font color** or **Background color**. The background paints the text box (with a small margin) and covers what is underneath; in the background, *Auto* is the paper color and **No background** removes it. It shows in the drawing and in the SVG; the DXF does not carry it.

## Drawings from before v2.0

When opened, the old syntax is converted to the new one just once, with a notice.

- **`x{=v}`**: Definition: becomes a formula with assignment. Example: `A{=b*h}`. Result: `$A:b*h$`.

- **`[=e]`**: Output: becomes a formula with **=** at the end. Example: `[=A]`. Result: `$A=$`.

- **Old formula**: What would now be read as an assignment or an output is left as a literal. Example: `$$a:b$$`. Result: `` $$`a:b`$$ ``.

---

[← 6. Dimensions](06-cotas.md) · [Index](README.md) · [8. Splines and paths (cams and trajectories) →](08-splines-y-trazados.md)
