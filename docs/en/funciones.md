# Functions and operators

Everything a formula accepts, in Dimensions, Texts (`x:…` and `expr=`), actuators and Graphs. Each example shows what it gives; all are checked against the app's engine in the automated tests (`test/funcref.test.mjs`). How formulas, variables and the reading order work is explained in [6. Dimensions](06-cotas.md) and [7. Text and calculation](07-texto-y-calculo.md).

[Index](README.md) · [7. Text and calculation](07-texto-y-calculo.md)

---

## Operators

They work in Dimensions, Texts (`x:…` and `expr=`), actuators and Graphs.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `+ - * /` | Addition, subtraction, multiplication and division. Also `÷`; between two vectors, `·` is `dot` and `×` is `cross` (see below). | `2+3*4` | `14` |
| `^` (`**`) | Power. | `2^10` | `1024` |
| Implicit | A number next to a parenthesis, π or a name multiplies. | `3(4+1)` | `15` |
| `√` | Square root of what follows. | `√16` | `4` |
| `;` y `, ` | They separate the values of a multi-argument function. `2,5` without a space is the number 2.5. | `max(3; 8)` | `8` |
| `< > <= >= == !=` | They compare: give 1 if true and 0 if not. Also `≤ ≥ ≠`. `==` and `!=` tolerate rounding. With a vector or a matrix they compare **element by element** (against a number, or against another of the same size) and give another of 0s and 1s: `[1, 5, 9] > 4` is `[0, 1, 1]`. | `0.1+0.2==0.3` | `1` |
| `a and b`, `a or b`, `not a`, `a xor b` | Logical operators. With a backslash they are drawn as a symbol and calculate the same: `\and` ∧, `\or` ∨, `\not` ¬, `\xor` ⊕ (also `\land \lor \lnot \wedge \vee \neg \oplus` and the characters `∧ ∨ ¬ ⊕`); without a backslash they are drawn as a word. A value is true if it is not 0; they give 1 or 0. Order: comparison first, then `not`, `and` and finally `or` and `xor`. `and` and `or` do not calculate the second side if the first already decides (like the branch `if` does not choose), so `n > 0 and f(n-1) > 0` can call itself. They are reserved words. | `2>1 and not 3<2` | `1` |
| `if(c; a; b)` (`si`) | If the condition `c` is not 0 the value is `a`, otherwise `b`. It only calculates the chosen branch. | `if(0==0; 0; 1/0)` | `0` |
| `if(v>2; a; b)` | With a vector or matrix condition it chooses **element by element** and gives a vector of the same size. Each branch is a number or a vector of that size, and it is only calculated if some element chooses it. So your own function with `if` accepts a column: `s(h):if(h>3000; 0.3; 20)` and `s(S_(:,2))`. | `if([1,5,3]>2; 10; 20)` | `[20, 10, 10]` |
| `a ≈ b` (`a ~~ b`) | Almost equal: 1 if |a − b| ≤ tolerance × max(1, |a|, |b|), otherwise 0. The tolerance (1e-12 by default) is changed in **Settings**. Use it to compare rounded results; `==` remains the app's equality. With the same tolerance, a unitless result (or each element of a vector or matrix) other than 0 with |x| ≤ tolerance is shown as `≈0` (rounding noise, not an exact zero). | `0.1+0.2 ~~ 0.3` | `1` |

## Constants

| Function | What it does | Example | Gives |
|---|---|---|---|
| `π` (`pi`) | Pi. A value that carries π is in radians. | `π` | `3.1416` |
| `e` | Euler's number. | `e` | `2.7183` |

## Trigonometry

The angles in **calculation texts and Graphs** follow the drawing option **Settings → Angles in**: in **radians** (new drawings: `sin(π/2)` gives 1) or in **degrees** (older drawings, which do not have the option: `sin(30)` gives 0.5). In degrees, if the argument carries π or is a drawing angle (an angular dimension such as `A1` or `l3.ang`) it is in radians. **Dimensions** and actuators always use degrees; in an angular dimension in radians, everything is in radians.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `sin` (`sen`), `cos`, `tan` | Sine, cosine and tangent. | `sin(30)` | `0.5` |
|  | With π, in radians. | `cos(π/3)` | `0.5` |
| `sec`, `csc`, `cot` | Secant, cosecant and cotangent, with the same rule. | `sec(60)` | `2` |
| `asin`, `acos`, `atan` | Inverses: return degrees (radians if the drawing is in radians). | `asin(0.5)` | `30` |
| `atan2(y; x)` | Angle of the point (x, y) in degrees, from −180 to 180. | `atan2(1; -1)` | `135` |
| `sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh` | Hyperbolic (they do not use angles). | `cosh(0)` | `1` |
| `deg(x)` | From radians to degrees. | `deg(π)` | `180` |
| `rad(x)` | From degrees to radians. | `rad(180)` | `3.1416` |
| `sind`, `cosd`, `tand` | Like sin, cos and tan, but the angle is always in degrees (regardless of the drawing's mode). | `sind(30)` | `0.5` |
| `asind`, `acosd`, `atand` | Inverses, with the result always in degrees. | `atand(1)` | `45` |

## Roots, powers and logarithms

| Function | What it does | Example | Gives |
|---|---|---|---|
| `sqrt` (`raiz`, `√`) | Square root. | `sqrt(2)` | `1.4142` |
| `exp` | e raised to x. | `exp(1)` | `2.7183` |
| `ln` | Natural logarithm. | `ln(e^2)` | `2` |
| `log` (`log10`) | Base-10 logarithm. | `log(1000)` | `3` |
| `abs` | Absolute value. | `abs(-7)` | `7` |
| `sign` (`signo`) | Sign: −1, 0 or 1. | `sign(-3)` | `-1` |
| `hypot(a; b; …)` | Square root of the sum of squares. | `hypot(3; 4)` | `5` |
| `nthroot(x; n)` | Real n-th root: with negative x and odd n it gives a negative (x^(1/n) would give a complex number). With units: nthroot(27'm^3; 3) = 3 m. | `nthroot(-27; 3)` | `-3` |
| `log2` | Base-2 logarithm. | `log2(8)` | `3` |

## Rounding, minimums and maximums

| Function | What it does | Example | Gives |
|---|---|---|---|
| `round(x; n)` (`redondear`) | Rounds to `n` decimals (0 if omitted). Halves round away from zero. | `round(2.675; 2)` | `2.68` |
| `floor` (`piso`) | Integer rounded down. | `floor(-2.5)` | `-3` |
| `ceil` (`techo`) | Integer rounded up. | `ceil(2.1)` | `3` |
| `trunc` | Removes the decimals. | `trunc(-2.7)` | `-2` |
| `mod(a; b)` | Remainder of a divided by b, with the sign of b. | `mod(-7; 3)` | `2` |
| `min(a; b; …)`, `max(a; b; …)` | The smallest and the largest of several values. | `min(4; 1; 9)` | `1` |
| `clamp(x; mín; máx)` | Clamps x to the interval. | `clamp(15; 0; 10)` | `10` |
| `fix` | Toward zero (like trunc). | `fix(-2.7)` | `-2` |
| `rem(a; b)` | Remainder of a divided by b, with the sign of a (mod takes the sign of b). | `rem(-7; 3)` | `-1` |
| `gcd(a; b)`, `lcm(a; b)` | Greatest common divisor and least common multiple (integers). | `gcd(12; 18)+lcm(4; 6)` | `18` |
| `factorial(n)` | n! (n an integer from 0 to 170). | `factorial(5)` | `120` |
| `n!` | The factorial with its notation: `5!`, `(n+1)!`, `x^n/n!`. It applies before the power (`3!^2` is 36), and `!=` is still "not equal to". | `4!` | `24` |
| `nchoosek(n; k)` | Combinations of n taken k at a time. | `nchoosek(5; 2)` | `10` |
| `rand()`, `rand(n)`, `rand(n; m)` | Uniform random numbers in [0, 1): one, an n×n or n×m matrix (`rand(1; 200)`, a row). The sequence is **reproducible**: each calculation of the drawing starts from the same seed, so an output and its graph show the same values. | `size(rand(2; 3))` | `[2, 3]` |
| `randn(…)` | Like rand, with a standard normal distribution (mean 0, deviation 1). For mean μ and deviation s: `μ + s*randn(1; n)`. | `numel(randn(1; 5))` | `5` |
| `randi(imax; …)`, `randi([a, b]; …)` | Random integers from 1 to imax, or from a to b; with n and m, a matrix. | `min(randi([4, 4]; 1; 3))` | `4` |
| `rng(semilla)`, `rng("shuffle")` | Changes the seed of rand, randn and randi from that point of the reading: another sequence, also reproducible. With `"shuffle"`, a new seed with each change of the drawing (and with each step of `wfile`): for a game or a simulation that must not repeat. Between changes it is kept: the screen is redrawn with the same draw. The seed is what counts. | `rng(7)` | `7` |

## Vectors and matrices

They are written in square brackets: the comma separates the elements of a row, the semicolon starts another row, and decimals use a point. They are used in Texts (`A:[1,2;3,4]`, `A=`); a dimension can read an element (`D1 = x_2`).

| Function | What it does | Example | Gives |
|---|---|---|---|
| `[1, 2, 3]`, `[1; 2; 3]` | Row vector and column vector. | `[1,2,3]^T` | `[1; 2; 3]` |
| `[V; M]`, `[A, b]` | By blocks: the elements can be vectors or matrices. The comma puts them side by side (same number of rows) and the semicolon one below the other (same number of columns). | `V:[2,1]`<br>`M:[1,3]`<br>`F:[5;10]`<br>`[V;M]^(-1)*F=` | `[1; 3]` |
| `a..b;n` | Range: `n` values from a to b, both included, in a column vector. | `x:0..1;5`<br>`x=` | `[0; 0.25; 0.5; 0.75; 1]` |
| `a..paso..b` | Range with step, not going past b (the step can be negative). | `x:10..-3..1`<br>`x=` | `[10; 7; 4; 1]` |
| `x_i`, `A_(i,j)` | Element, counting from 1. The indices can be formulas: `x_(i+1)`. | `A:[1,2;3,4]`<br>`A_(2,1)=` | `3` |
| `A_(i,:)`, `A_(:,j)` | Row i and column j. | `A:[1,2;3,4]`<br>`A_(:,2)=` | `[2; 4]` |
| `f(…)_(i,j)`, `[…]_(i,j)` | The index also goes after a call or a written matrix: the element (or the row, the column, the part) of the result, without storing it in a name first. | `H(x,y):[2*x, y; y, 2]`<br>`H(3,1)_(1,1)=` | `6` |
| `^T` | Transpose. | `[1,2;3,4]^T` | `[1, 3; 2, 4]` |
| `+ -` | Between matrices of the same size, or a number with each element. | `[1,2]+10` | `[11, 12]` |
| `*` | Matrix product (or number times matrix). | `[1,2;3,4]*[5;6]` | `[17; 39]` |
| `.* ./ .^` | Element by element. | `[1,2,3].^2` | `[1, 4, 9]` |
| Single-argument functions | On a matrix, they apply to each element. | `sqrt([4,9])` | `[2, 3]` |
| `inv(A)`, `A^(-1)` | Inverse (warns if it is singular or not square). | `inv([2,0;0,4])` | `[0.5, 0; 0, 0.25]` |
| `A^n` | Integer power of a square matrix. | `[1,1;0,1]^3` | `[1, 3; 0, 1]` |
| `det` | Determinant. | `det([1,2;3,4])` | `-2` |
| `trace` | Trace: sum of the diagonal. | `trace([1,2;3,4])` | `5` |
| `diag` | From a vector, the diagonal matrix; from a matrix, its diagonal. | `diag([1,2])` | `[1, 0; 0, 2]` |
| `eye(n)` | n×n identity matrix. | `eye(2)` | `[1, 0; 0, 1]` |
| `rows`, `cols`, `len` | Rows, columns and number of elements. | `len([1,2;3,4])` | `4` |
| `sum`, `prod` | Sum and product of all the elements. | `sum([1,2;3,4])` | `10` |
| `mean`, `median` | Mean and median. | `median([4,1,3,2])` | `2.5` |
| `std`, `variance` | Sample standard deviation and variance (divided by n−1). | `variance([2,4,4,4,5,5,7,9])` | `4.5714` |
| `norm` | Euclidean norm (Frobenius for a matrix). | `norm([3,4])` | `5` |
| `min(x)`, `max(x)` | With a single vector: its smallest and largest element. | `max([4,1,9])` | `9` |
| `cumsum`, `cumprod` | Cumulative sum and product. | `cumsum([1,2,3])` | `[1, 3, 6]` |
| `dot(a; b)` | Dot product. Also written `a · b` (or `a ⋅ b`), in any orientation except column by row (`a · bᵀ`), which is the outer product, a matrix. | `dot([1,2,3]; [4,5,6])` | `32` |
| `cross(a; b)` | Cross product of 3-element vectors. Also written `a × b`. With three vectors, `a×b×c` and `a·b×c` are ambiguous and give an error: use parentheses. | `cross([1,0,0]; [0,1,0])` | `[0, 0, 1]` |
| `dist(p; q)` | Distance between two points (vectors of the same size, with their units). | `dist([0,0]; [3,4])` | `5` |

## Building and reordering matrices

Those that reorder keep the units and the complex numbers.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `zeros(n; m)`, `ones(n; m)` | Matrix of zeros or ones (n×n with a single value). | `zeros(2; 3)` | `[0, 0, 0; 0, 0, 0]` |
| `linspace(a; b; n)` | n evenly spaced values from a to b (100 if n is omitted). **It gives a row vector**, as in MATLAB, unlike the range `a..b;n`, which gives a column one: for a column use `linspace(a; b; n)^T` or the range. | `linspace(0; 1; 5)` | `[0, 0.25, 0.5, 0.75, 1]` |
| `logspace(a; b; n)` | n values from 10^a to 10^b on a logarithmic scale (50 if n is omitted). | `logspace(0; 2; 3)` | `[1, 10, 100]` |
| `numel(A)`, `size(A)` | Number of elements (also of a string vector); [rows, columns]. | `size([1,2,3;4,5,6])` | `[2, 3]` |
| `transpose(A)` | Transpose (like A^T). | `transpose([1,2;3,4])` | `[1, 3; 2, 4]` |
| `sort(v)` | Sorts a vector from smallest to largest. | `sort([3,1,2])` | `[1, 2, 3]` |
| `flip(v)`, `fliplr(A)`, `flipud(A)` | Reverses the order: a vector; the columns (left-right); the rows (top-bottom). | `fliplr([1,2;3,4])` | `[2, 1; 4, 3]` |
| `repmat(A; n; m)` | Repeats A n times downward and m times to the right. With a string or a vector of strings (a vector of strings is a list, with no rows or columns) it gives n·m copies in a list: `repmat(""; 1; 24)` is 24 empty strings. | `repmat([1,2]; 2; 2)` | `[1, 2, 1, 2; 1, 2, 1, 2]` |
| `reshape(A; n; m)` | The same elements as n×m, taken column by column. | `reshape([1,2,3,4,5,6]; 3; 2)` | `[1, 4; 2, 5; 3, 6]` |
| `horzcat(A; B; …)`, `vertcat(A; B; …)` | Side by side and one below the other (like [A, B] and [A; B]). With strings and vectors of strings it joins them into a single vector of strings: `nm:horzcat(nm; "x")` makes it longer. | `vertcat([1,2]; [3,4])` | `[1, 2; 3, 4]` |
| `kron(A; B)` | Kronecker product. | `kron([1,2]; [1;1])` | `[1, 2; 1, 2]` |
| `any(v)` | 1 if any element is not 0. | `any([0,0,3])` | `1` |
| `find(v)` | The positions (from 1; in a matrix, column by column) of the elements that are not 0; 0 if there are none. With a comparison, which elements meet it: `find(v > 100)` gives the positions, and `v_(find(v > 100))` the values. | `find([4,120,7,300] > 100)` | `[2, 4]` |

## Linear algebra

With real numbers (inv, det, linsolve and eig also with complex numbers). eig supports up to 12×12.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `linsolve(A; b)` | x such that A·x = b. If A is not square, by least squares. | `linsolve([2,1;1,3]; [3;5])` | `[0.8; 1.4]` |
| `rank(A)` | Rank. | `rank([1,2;2,4])` | `1` |
| `cond(A)` | Condition number (using singular values). | `cond([1,0;0,2])` | `2` |
| `pinv(A)` | Pseudoinverse (works with singular or non-square matrices). | `pinv([1,2;2,4])` | `[0.04, 0.08; 0.08, 0.16]` |
| `eig(A)` | Eigenvalues, in a column; complex if there are any. | `eig([2,1;1,2])` | `[1; 3]` |
|  |  | `eig([0,1;-1,0])=` | `[-1j; 1j]` |

## Differences, cumulative sums and integrals

| Function | What it does | Example | Gives |
|---|---|---|---|
| `diff(v)` | Differences between consecutive elements. | `diff([1,4,9,16])` | `[3, 5, 7]` |
| `cummax(v)`, `cummin(v)` | Running maximum and minimum. | `cummax([1,3,2,5,4])` | `[1, 3, 3, 5, 5]` |
| `mode(v)` | The most frequent value (with a tie, the smallest). | `mode([1,2,2,3,3])` | `2` |
| `trapz(x; y)`, `cumtrapz(x; y)` | Trapezoidal integral of data (and cumulative). With a single vector, step 1. | `trapz([0,1,2]; [0,1,4])` | `3` |
| `integral(expr; x; a; b)` | Integral of an expression in the variable x, between a and b (numerical, adaptive). As in fzero, the variable is named. Also with the notation `int_0^3 x^2 dx` (drawn as ∫): the differential closes the integrand and gives the variable, and they nest (`int_0^2 int_0^x y dy dx`). With units: those of expr times those of x. | `integral(x^2; x; 0; 3)` | `9` |
| `sumatoria(expr; k; a; b)`, `productoria(expr; k; a; b)` | The sum (or the product) of expr with k = a, a+1, …, b (integers, without units); empty it is 0 (1). It is also written with the notation `sum_(k=1)^8(k^2)` and `prod_(k=1)^n(k)` (drawn as Σ and Π; the summand goes in parentheses). Inside, k also works as an index: `sum_(i=1)^3(v_i)`. The terms can be **vectors or matrices**: the sum is the matrix sum and the product, the matrix product in the order of k (for example, Sylvester's formula with `\sum` and `\prod`). The index can be called `j`. | `sum_(k=1)^8(k^2)` | `204` |

## Interpolation and polynomials

A polynomial is the vector of its coefficients, from highest degree to lowest: [1, 0, -2] is x² − 2.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `interp1(xs; ys; x)` | Linear interpolation in a table (x a number or a vector; keeps the units of ys). Outside the table it gives ⚠; with `interp1(xs; ys; x; "extrap")` it extrapolates using the first or last segment. | `interp1([0,1,2]; [0,10,40]; 1.5)` | `25` |
| `interp1` with `"spline"` | **Cubic** interpolation (spline, as in MATLAB): a smooth curve through all the points of the table, with continuous first and second derivatives. With 3 points it is the parabola through them. To graph it, a dense x vector: `tt:0..0.01..6` and the series `interp1(xs; ys; tt; "spline") vs tt`. It also accepts `"extrap"`. | `interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")` | `3.375` |
| `polyval(p; x)` | Value of the polynomial at x. | `polyval([1,0,-2]; 3)` | `7` |
| `roots(p)` | Roots (column); complex if there are any. The coefficients go **from the highest degree to the lowest**, as in MATLAB; SMath's `polyroots` takes them the other way round (from the constant term to the highest degree): with a vector written that way, use `roots(flip(p))`. | `roots([1,-6,11,-6])` | `[3; 2; 1]` |
|  |  | `roots([1,0,1])=` | `[1j; -1j]` |
| `polyfit(x; y; n)` | Degree-n polynomial by least squares. | `polyfit([0,1,2]; [1,3,5]; 1)` | `[2, 1]` |
| `conv(p; q)` | Product of polynomials. | `conv([1,1]; [1,-1])` | `[1, 0, -1]` |
| `polyder(p)`, `polyint(p)` | Derivative and integral (with constant 0). | `polyder([1,2,3])` | `[2, 2]` |

## Custom functions

They are defined in a text and used in outputs, variables and dimensions. They can call other functions and themselves.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `f(x):…` | Function of one parameter. | `f(x):x^2+1`<br>`f(3)=` | `10` |
| `g(a; b):…` | Several parameters, separated by `;` or `,`. | `g(a; b):a*b+1`<br>`g(2; 5)=` | `11` |

## Complex numbers

`j` is the imaginary unit (`3+4j`); a number can also take the suffix: `2.5j` or `2.5i` (the letter `i` alone is still a variable). The square root of a negative number gives a complex number: `sqrt(-4)` is `2j`, `ln(-1)` is `πj`, and a negative base with a non-integer exponent gives a complex number. Operations, powers, functions (sin, exp, ln, sqrt…), matrices (inv, det, product) and units (an impedance in Ω) all work. Complex numbers can only be compared with `==` and `!=`. A dimension, a graph or the condition of an if needs a real number: abs, angle, real or imag give one.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `abs(z)` | Modulus (absolute value). | `abs(3+4j)` | `5` |
| `angle(z)` | Argument (in degrees or radians, depending on the drawing). | `angle(1+1j)` | `45` |
| `real(z)`, `imag(z)` | Real and imaginary part. | `real((1+2j)*(3-1j))` | `5` |
|  |  | `imag((1+2j)*(3-1j))` | `5` |
| `conj(z)` | Conjugate: z·conj(z) = |z|². | `real((3+4j)*conj(3+4j))` | `25` |

## Strings

A string goes between quotes: `"Cumple"` (the iPad's curly quotes “ ” work too; `""` inside is one quote). They are joined with `+` and compared with `==` and `!=`; a number is converted with `num2str` (with its unit). `["a", "b"]` is a string vector (`v_2` is the second). In the result they are shown in typographic quotes. For a check message: `if(σ<Sy, "Cumple", "No cumple")`.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `num2str(x; n)`, `string(x)` | A number as text, with its unit and as the app shows it (n fixed decimals if given). | `"Tensión: " + num2str(210.254'MPa)=` | `“Tensión: 210.254 MPa”` |
| `sprintf(formato; …)` | Format: %d, %f, %.2f, %e, %g, %s, %%. Without units: divide by the unit you want (F/1'kN). | `sprintf("%.1f kN"; 12.345)=` | `“12.3 kN”` |
| `str2double(s)` | The number written in a string (just a number: `"3.25"`, `"-2e3"`). | `str2double("3.25")*2` | `6.5` |
| `str2num(s)` | Evaluates the string as an expression, as in MATLAB: it can be a number, a calculation, a matrix, a quantity with units, or use variables defined **earlier** in the drawing (and functions). If it is not understood it gives ⚠ with the reason. To read just a number, `str2double`. | `str2num("2+3")*2` | `10` |
| `eval(s)` | Runs the string as statements (like `seq`: steps separated by `;`, with `a:2` for local variables) and equals the last step. Useful for a string that is a definition: `eval("q:[1,2;3,4]")` gives the matrix, but `q` does not become defined in the drawing (to keep it, `M:eval(s)`). A final `=` asks for the value, as in a text: `eval("q_(2,2)=")` is `q_(2,2)`. It sees the variables defined **earlier**. It can use `wfile`, `rfile` and `play` (`str2num`, which is for expressions only, cannot). | `eval("a:2; a*3")` | `6` |
| `strcat(a; b; …)` | Joins strings (like +). | `strcat("A"; "-"; "CAD")=` | `“A-CAD”` |
| `typeof(x)`, `isa(x; "tipo")` | What arrived in a function: `"number"`, `"string"`, `"strings"`, `"matrix"`, `"complex"`, or a drawing object (`"point"`, `"line"`, `"circle"`, `"arc"`, `"ellipse"`, `"spline"`, `"contour"`, `"group"`), a text (`"text"`) or a dimension (`"dimension"`). `isa` gives 1 if it is of that type and 0 if not; `isa(x; "earc")` gives 1 only for an elliptical arc (which `typeof` also calls `"ellipse"`, like the full ellipse: ask about `"earc"` first). They work with `varargin`: `if isa(varargin_1; "line"): …`. | `typeof("a")=` | `“string”` |
| `error("mensaje")` | Stops the calculation with that message, to validate what a function receives: `else: error("solo se admite T, L o R")`. The message is flagged in the text, with the name of the function. |  |  |
| `upper`, `lower`, `strtrim`, `reverse` | Uppercase, lowercase, trimmed of spaces at the ends, reversed. | `upper("abc")=` | `“ABC”` |
| `strrep(s; viejo; nuevo)`, `replace(s; viejo; nuevo)` | Replaces all occurrences. | `strrep("a-b-c"; "-"; "+")=` | `“a+b+c”` |
| `isempty(s)` | 1 if the string is empty (or all of those in a string vector); a number or a vector is never empty. | `isempty("")` | `1` |
| `strsplit(s; sep)`, `strjoin(v; sep)` | Splits a string into a string vector (by spaces if sep is not given) and joins them back. | `strjoin(strsplit("a,b,c"; ","); " | ")=` | `“a | b | c”` |
| `strlength(s)` | Number of characters. | `strlength("hola")` | `4` |
| `contains`, `startsWith`, `endsWith` | 1 if the string contains, starts with or ends with the pattern. | `contains("hola mundo"; "mun")` | `1` |
| `strfind(s; patrón)` | Positions (from 1) where the pattern appears; 0 if it does not appear. | `strfind("abcabc"; "bc")` | `[2, 5]` |
| `strcmp(a; b)`, `strcmpi(a; b)` | 1 if they are equal (strcmpi, ignoring case). | `strcmpi("Abc"; "aBC")` | `1` |
| `extractBefore`, `extractAfter`, `extractBetween` | What comes before or after a pattern (or a position), or between two; with two numbers, between those positions (inclusive). | `extractAfter("x=10"; "=")=` | `“10”` |
|  | Between two positions. | `extractBetween("abcdef"; 2; 4)=` | `“bcd”` |

## Programs

Steps in order and loops inside a formula. Inside, `s:valor` assigns a **local** variable: it is valid only in that formula (it does not create document variables or change those outside). They can be written on several lines, with indentation, and are drawn as written. A loop is capped at 100,000 iterations and 1.5 s: if it exceeds that, it warns instead of freezing the app.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `seq(a; b; …; r)` | Does the steps in order and takes the value of the last one. | `seq(a:2; b:a^2; a+b)` | `6` |
| `for(i; inicio..fin; cuerpo)` | Repeats the body with i = start, start+1, … up to end (if end < start, no times). With a step, `inicio..paso..fin` (`0..0.1..1`; with a negative step it counts down: `10..-1..1`). With a vector instead of the range, i takes each element. It is worth what the last pass gave (0 if there was none). It is a piece of an expression: what it assigns inside is local to it and does not create drawing variables. To carry it out, hand it over with `seq(…; resultado)` (`a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)`) or write a `%` block with `for i in …:`. | `suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)`<br>`suma2(10)=` | `385` |
| `while(condición; cuerpo)` | Repeats the body while the condition holds. For several steps in the body, `seq(…)`. | `seq(k:0; while(k^2<50; k:k+1); k)` | `8` |
| `break()`, `continue()` | Inside a for or a while: `break()` exits the loop; `continue()` moves on to the next iteration. In a script they are written alone on their line: `break`, `continue`. | `seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)` | `6` |
| `return(x)` | Ends the function (or the script) with the value x, without going on. In a script, `return x`. | `seq(return(5); 7)` | `5` |
| `v_i:valor`, `A_(i,j):valor`, `A_(2..3,1):valor`, `A_(:,2):[…]` | Assigns an element, or a range of rows and columns (`:` is all, `end` the last one), of a vector or matrix (also of strings or with cells of different types) inside a program, on a local copy: the document variable does not change outside. One value for all the cells of the range, or one of the same shape (a vector works in a row or a column). An index past the end extends the matrix (`A_(end+1,1):x` adds a row): with zeros (with empty strings in a vector of strings, or if the drawing asks for it with the matrix editor checkbox) (useful for building a vector in a `for`: if the variable did not exist or has a single element, it grows as a column). A text in a numeric matrix leaves it with cells of different types. A numeric target with units does not take another magnitude; a vector of unitless zeros takes that of the first value. | `seq(p:[1,2,3]; p_2:7; sum(p))` | `11` |

## Drawing from a script

A calculation text can **draw**: `point`, `line` and `circle` create points, lines and circles and return their **name** (a string), which is how the others refer to them. What is generated is governed by the script: its points are fixed, they are identified by their name (local to the text that draws them; from another text you use the **variable** that holds it, without quotes: `s1:line(p5, pto2)`, and it knows which text it comes from; in a spline and between quotes the name is still local to the text) and they update on their own when the variables the script reads change. You can put dimensions and constraints on them, but you cannot move, trim or delete them by hand: you change the call, or you switch the text to **Manual run** (checkbox in its properties): the text sits in a frame with a ▶ button, draws only when you press it, and what it draws is **free** (normal elements, in a new group, with no link to the script: you can move, delete and constrain them, and they are not regenerated). Each press adds another group, it does not replace the previous one. When you tick the checkbox, what the text already drew live is released as it is (same elements, with their dimensions and constraints). A **function of yours** can also draw: you call it by assigning the result, `r:f(x)` (a statement with "=" only displays and does not draw); `r` is what the function returns and what it creates inside is named like `r.pa`, `r.pb`…, after its local variable. A point of the drawing (`p5`) or a generated one is passed as an argument, and inside the function reads `p.x` and `p.y`. What the function drew in its local variables is read from outside as part of `r`: `r.pa` is the point and `r.pa.x` its coordinate (it also works as an argument: `line(r.pa; q)`); local numbers (`w`) do not come out, they stay local. A point you drew yourself (`p5`) also works as an endpoint of a line, an arc or a spline, or as the center of a circle: `line(p5; pto2)`; if you move it, what is drawn follows it (with an arc, its two endpoints must stay at the same distance from the center). A dimension between two generated things becomes a reference dimension. If you remove a call, what it drew disappears. The variable that holds what you draw has the same properties as the drawing elements: `p.x`, `p.y` on a point; `l.L` (or `l.len`) and `l.ang` on a line; `c.r`, `c.d`, `c.x`, `c.y` on a circle; `r`, `x`, `y` on an arc. They are computed from what the script asked for (not read from the drawing), are valid further down in the reading order and, if a variable has the same name as a drawing element (`p1`), the variable wins. As always in the reading order, the script goes above or to the left of whatever reads it. If the text reads a reference dimension that measures what the text itself draws, it is a loop: the app warns and leaves what was generated as it was. When you select something generated, the status bar says which text it comes from (tap it to see it) and the text is highlighted.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `point(x; y)`, `point("A"; x; y)` | Creates a point at (x, y), in drawing units, and returns its name. It is fixed. Without a label it is named after the variable you assign it to (`a:point(10; 5)` is the point "a"); if one statement creates several (a for, a function), the first takes that name and the others "a#2", "a#3"… With the label, the name is the one you write. The name is local to the text. | `a:point(10; 5)`<br>`a=` | `“a”` |
| `line(a; b)`, `line(a; b; "eje")` | A line between two points already created with point (by name or by the variable that holds it). The line type is optional ("eje", "oculta"…); without it, continuous. | `line("A"; "B")=` | `“A-B”` |
| `circle(c; r)`, `circle(c; r; "oculta")` | A circle centered at the point c (created with point) and radius r. The line type is optional. | `circle("A"; 4)=` | `“o(A)”` |
| `arc(c; a; b)` | An arc centered at the point c with ends a and b (created with point), from a to b counterclockwise. a and b must be at the same distance from c, which is the radius. Optional line type. | `arc("O"; "A"; "B")=` | `“arc(O,A-B)”` |
| `ellipse(c; a; b)` | An ellipse with center c, a at the end of axis 1 and b at a point of axis 2 (its distance to axis 1 is the semi-minor axis); all three are points created with point. With an optional line type. | `ellipse("C"; "A"; "B")=` | `“ellipse(C,A,B)”` |
| `earc(c; a; b; p1; p2)` | The elliptical arc of that ellipse that goes from p1 to p2 counterclockwise; p1 and p2 must lie on the ellipse (if not, the app warns). With an optional line type. | `earc("C"; "A"; "B"; "P"; "Q")=` | `“earc(C,A,B,P,Q)”` |
| `spline(["A", "B", "C"])` | A spline through the named points (at least 2), created with point. A second string "cerrado" (closed) closes it (at least 3 points); another one is the line type: `spline(["A", "B", "C"]; "cerrado"; "eje")`. | `spline(["A", "B", "C"])=` | `“spline(A,B,C)”` |
| `contour(l1; a1; l2)` | Groups as a **contour** the elements you give: variables that hold a line, an arc, an ellipse or a spline drawn by the script (at least 2). A loose string is the name of the group: `k:contour(ab; bc; cd; da; "perfil")`. It is defined by the **elements** and not by the points, because several can pass between two points (a line and an arc) and one point can be in more than one contour. The group is generated like what it groups: change the elements of the call and its members change; if you remove the call, it dissolves and its elements are left loose. If an element was not drawn, or is already in another group, the app warns. It is assigned like the others (`k:contour(…)`). | `ab:line("A"; "B")`<br>`bc:line("B"; "C")`<br>`contour(ab; bc)=` | `“contour(2)”` |
|  | A rectangle that depends on w and h: change them and it redraws. | `w:40`<br>`h:30`<br>`p1:point(0; 0)`<br>`p2:point(w; 0)`<br>`p3:point(w; h)`<br>`p4:point(0; h)`<br>`s1:line(p1; p2)`<br>`s2:line(p2; p3)`<br>`s3:line(p3; p4)`<br>`s4:line(p4; p1)=` | `“p4-p1”` |

## Equations

They are solved numerically (Levenberg-Marquardt): starting from an initial value, it looks for the value that satisfies the equation. With several roots it gives the one closest to the initial value; if it does not find one, it warns. `fzero` solves one equation inside any formula; `solve` solves a system, and goes alone on a text line ending in `=` (its full rules, goals on the drawing included, in [Reading order](07-texto-y-calculo.md#reading-order) in Text and calculation).

| Function | What it does | Example | Gives |
|---|---|---|---|
| `fzero(ecuación; x; inicial)` | The value of x that satisfies the equation, written with `==` (`x^2 == 2`) or as an expression equal to 0 (`x^2-2`). The initial value carries the units of x; without it, it uses the value of x at that point, or 1. | `fzero(x^2 == 2; x; 1)` | `1.4142` |
|  | With units: the force that gives a moment of 30 kN·m with an arm of 2 m (in kN). | `fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)` | `15` |
| `ode(derivadas; t; [estados]; [iniciales]; a; b)` | Solves a system of **ordinary differential equations** y′ = f(t, y) from a to b (numeric, adaptive step, relative tolerance 10⁻⁶). The derivatives are a vector with one expression per state, written with the independent variable and the names of the states, as in `fzero`; they use the variables and functions of the drawing. The output is a matrix with one row `[t, y₁, y₂, …]` per instant (201 rows by default). A higher-order equation is written as a system: `x″ = −x` are the states `[x; v]` with the derivatives `[v; -x]`. No units for now. | `ode(-y; t; y; 1; 0; 1; 2)` | `[0, 1; 0.5, 0.6065; 1, 0.3679]` |
| `ode(…; n)`, `ode(…; n; parada)` | n is the number of equal intervals of the output (n + 1 rows) and stop is a condition, such as `h<=0`: the integration ends where it holds and the last row is that instant. If the derivative cannot be computed at a point (for example, outside a table), the step is shrunk; if there is no way to go on, it tells you at which t. The rows are plotted as columns: `S_(:,2) vs S_(:,1)`. |  |  |
| `odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)` | The same as `ode`, with the equations **written as on paper**: `m*v'(t) == …`, `v(t) == h'(t)` (or `deriv(v(t), t)`); the initial conditions `h(0) == h_{0}` (and `v'(0) == …` for higher-order ones); and the unknown functions with their variable, `[h(t); v(t)]`, which give the order of the columns of the output `[t, h, v]`. Each equation has a single `==` and can mix the derivatives (they are linear in them: they are solved numerically at each step, so your functions and tables work). A higher-order equation is reduced to first order by itself: `x''(t) == -x(t)` gives the columns `[t, x, x']`. As in `ode`, you can then give the number of intervals and a stop condition with the unknowns (`h(t)<=0`). The conditions are at the instant where the interval starts, one per state. An equation or a condition can be the **name of a formula** defined before: with `Ec1::m*v'(t) == …` and `C1::h(0) == h_{0}`, `odesolve([Ec1; Ec2]; [C1; C2]; …)` works, and they can be mixed with the ones written there. No units for now. It takes almost the same time as `ode`, which remains the explicit form. | `odesolve([y'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)` | `[0, 1; 0.5, 0.6065; 1, 0.3679]` |
| `solve(ec1; ec2; x; y)=` | Solves a system: the expressions with `==` are the equations and the bare names, the unknowns (at least as many equations as unknowns). Each unknown is defined before with its initial value, which sets its unit; the output shows the solution and, from that line on, each unknown is worth its solution. If it does not find it, it gives ⚠: try other initial values. | `x:1`<br>`y:1`<br>`solve(x+y==10; x-y==2; x; y)=`<br>`x*y=` | `24` |
|  | A nonlinear system: two numbers with product 12 and sum 7. With other initial values it can give the other solution (a = 3, b = 4). | `a:2`<br>`b:2`<br>`solve(a*b==12; a+b==7; a; b)=`<br>`a=` | `4` |
|  | With units: a force times an arm give 30 kN·m, and the force is 3 kN for each meter of the arm. | `F:1'kN`<br>`L:1'm`<br>`solve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=`<br>`L/(1'm)=` | `3.162` |
| `solve([ec1; ec2], [x; y])=` | The same with two column vectors, the equations and the unknowns: for a large system that does not fit on one line. The output is a vector `[x=…; y=…]`. With decimal comma: `solve([ec1 | ec2]; [x | y])=`. | `x:1`<br>`y:1`<br>`solve([x+y==3; x-y==1], [x; y])=`<br>`x=` | `2` |

## Symbolic calculation

A line that ends in `==` is calculated **symbolically** and drawn with **≡**: the result is a formula, not a number (`=` still gives the number, with the values at that point). Variables that already have a value stay as symbols (`a*x^2` gives `a·x²`), so the result holds even if they change. Before it is shown, each result is **checked with numbers** at several points; if it does not match the expression, you get ⚠ instead of a doubtful result. The engine (Compute Engine) is downloaded the first time it is used (about 2 MB; while it arrives, the output shows "…"); after that it works offline. With "Angles in degrees", sin, cos and tan take degrees here too (the derivative of sin(x) carries π/180).

| Function | What it does | Example | Gives |
|---|---|---|---|
| `expr==` | Simplifies: the symbolic result of the expression. | `(x^2-1)/(x-1)==` | `x+1` |
| `deriv(expr; x)`, `deriv(expr; x; n)` | Derivative with respect to x (of order n, from 0 to 50; order 0 is the expression itself, and n can be a drawing variable). It is drawn d/dx. With `==`, the formula; with `=`, its value at the value x has at that point, with the units of the expression divided by those of x: up to order 4 with finite differences (numeric) and, from there on, with the exact symbolic derivative evaluated at the point (finite differences lose one or two digits per order). | `deriv(x^2*y; x)==` | `2*x*y` |
| `f'(x)`, `f''(x)` | The derivative of a function of yours `f` with one parameter, when you have not defined an `f'` of your own (if you define it, yours wins, as always with primes). `f'(2)=` is its value at 2 and `f'(x)==` the formula; `f''`, `f'''`… are the derivatives of order 2, 3… It is equivalent to `deriv(f(x); x; n)`, and the argument can be an expression (`f'(2*x)==` differentiates f and evaluates it at 2x). With several parameters use `deriv`. | `f(x):x^3`<br>`f'(2)=` | `12` |
|  | The value of the derivative at x = 3. | `x:3`<br>`deriv(x^2; x)=` | `6` |
|  | Second derivative. | `deriv(x^3; x; 2)==` | `6*x` |
|  | Of a function of the document: its formula is used. With `g(x):deriv(f(x); x)==` the formula of g is the derivative (exact, and calculated only once). | `f(x):x^3`<br>`g(x):deriv(f(x); x)==`<br>`g(2)=` | `12` |
| `integral(expr; x)`, `int(expr)dx` | Indefinite integral (without the constant). It is drawn ∫ … dx. Only with `==`: it has no numeric value. If it has no symbolic form (like ∫ sin(x)/x), it gives ⚠: use the integral with limits, which is numeric. | `int(x*e^x)dx==` | `x*e^x-e^x` |
|  | With limits and `==`: the exact value (with `=`, the numeric one). | `int_0^1(x^2)dx==` | `1/3` |
| `expand(expr)`, `factor(expr)` | Expand and factor (only with `==`). | `factor(x^2-5*x+6)==` | `(x-3)*(x-2)` |
|  |  | `expand((x+1)^2)==` | `x^2+2*x+1` |
| `[…]==` | Vectors and matrices: each element on its own (and each one is checked, as well as the whole result). Useful for the gradient or the Hessian. Matrix operations work (`+ - *`, `.* ./ .^`, `^T`, `A^n` with n a whole number, blocks), one-value functions on a matrix (`sin([x, y])`), `deriv`, `integral`, `expand` and `factor`, and those that reorder, add or multiply: `transpose`, `diag`, `trace`, `sum`, `prod`, `mean`, `cumsum`, `dot`, `cross`, `kron`, `reshape`, `repmat`, `fliplr`, `horzcat`, `polyval`, `conv`, `polyder`, `polyint`, `size`… Also `det` (up to 6×6), `inv` and `A^(-n)` (up to 4×4), `linsolve` with a square A, `norm`, `dist`, `variance`, `std`, `eig` (up to 2×2) and `roots` (up to degree 2). Those that sort or compare (`max`, `sort`, `rank`…) and those that create (`eye`, `zeros`, `linspace`) only with numbers. With `H(x; y):[…]==` the formula of H is the exact matrix, and `H(x; y)_(1; 2)==` is one of its elements. | `f(x;y):x^2*y`<br>`[deriv(f(x;y); x), deriv(f(x;y); y)]==` | `[2*x*y, x^2]` |
| `"texto"==` | A string is an **opaque symbol**: it is operated like a letter and not like the number it looks like (`"1"` is not 1, so `a*"1"` is not simplified to a). It serves to carry text cells of a matrix through the symbolic calculation. With a string in the expression, units are treated as symbols (the string could carry any unit); without strings, adding different magnitudes gives the reason (`a'm+2*b`). | `[a,"2";3,4]*["1";b]==` | `[a*“1”+“2”*b; 3*“1”+4*b]` |
| Programs | A program (`seq`, `for`, `while`, `if`, or a function written with %) is also calculated with `==`: its variables hold formulas, not numbers. `x_k` with k = 2 is the symbol x_2, and `m_(j,k):…` fills a matrix. A function that is a program receives its values as formulas: `Hesse(f(x))==` differentiates the formula of f. The limits of `for` and the conditions of `if` and `while` must be computable with numbers; conditions accept `and`, `or`, `not` and `xor`. With `f::…` (symbolic assignment) you write `Hesse(f)==`. | `n:2`<br>`f(x):x_1^2*x_2`<br>`grad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)`<br>`grad(f(x))==` | `[2*x_1*x_2; x_1^2]` |
| `solve(ec; x)==` | Symbolic isolation: the solutions as formulas (without assigning anything; with `=` it is the numeric `solve`). Also systems: `solve(ec1; ec2; x; y)==`. | `solve(sigma==M*c/I; I)==` | `M*c/σ` |

## Data between drawings

They store a value to read it later or from another drawing. The data lives in this browser, on this device (File → Data shows, exports and imports it). They are written when a change to the drawing is confirmed, not while dragging or in the simulation; rfile always reads what is stored, so with `c:rfile(n)` and `wfile(c+1; n)` each change adds 1 and the last stored value is shown.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `wfile(valor; Nombre)` | Stores the value (a number with its unit, a vector, a matrix, a matrix with cells of different types or a string) in the data file <i>Name</i> and equals 1. The name is not evaluated: it is that of a variable (its value does not matter, nor whether it exists) or a string with an extension, `"datos.txt"`. The file is text with A-CAD syntax and a decimal point: `12'kN`, `[1, 2; 3, 4]'mm`, `"texto"`, `["id", "L"; 1, 5'mm]` (each cell with its unit). | `a:12'kN`<br>`wfile(a; MiVariable)=` | `1` |
| `rfile(Nombre)` | The value stored with `wfile`, with its units: `q:rfile(MiVariable)` gives 12 kN. If there is no data with that name, it gives ⚠. |  |  |
| `rfile(Nombre; inicial)` | What is stored or, if there is not yet any data with that name, <i>inicial</i> (which is only calculated then): useful for getting started, `c:rfile(n; 0)`. It is an A-CAD extension. | `rfile(NoExiste; 42)` | `42` |
| `importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)` | Reads a file from the **Data** folder (a CSV, a PRN, text with columns; import it in File → Data) as a matrix, a vector (one row or one column) or a number (one cell). <i>nombre</i>: the file, a string. <i>d_dec</i>: `"."` or `","` (0: the drawing's). <i>d_arg</i>: `";"` or `","`, the argument separator of the expressions in the file (0: the drawing's; it cannot be the decimal one). <i>d_col</i>: what separates the columns (0: spaces; `"	"` is the tab; a cell in quotes or between `$` is not split). <i>r_1</i>, <i>r_2</i>, <i>c_1</i>, <i>c_2</i>: first and last row and column to read, from 1 (0: from the first or to the last); this skips a header. <i>f</i>: 0 numbers; 1 expressions (`"texto"`, `$matemáticas$`, a calculation like `2*3`, with units); 2 mixed (a number is a number, `"texto"` and `$…$` as in 1, and other text goes as is). If there is text and numbers (or different units) the result is a matrix with cells, sliced like any matrix (`M_(2..end;2)`); if everything is text in a row or column, a vector of strings. The expressions are calculated on their own, without the drawing's variables. Trailing parameters that are 0 may be left out. The data change in File → Data. |  |  |
| `entered(nombre)` | Equals 1 in the step started by an Enter on the text that defines <i>nombre</i> (in in-place editing, even without changing it) and 0 in any other step: opening the drawing, moving something, editing another text. To run a command when it is confirmed: `wfile(si(entered(orden); hacer(x; orden); x); Estado)`. | `entered(x)` | `0` |

## Sounds

Audio files in the device's data folder (File → Data…: they are imported with a name, tested, exported and deleted). When imported they are downsampled (one channel, 16 kHz, 8 bits): about 16 KB per second. The drawing embeds those it names in quotes, `play("nombre")`, and restores them on opening if they are missing; a name built from a variable does not travel with the drawing.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `play("nombre")` | Plays the drawing's sound with that name, once, in the step that confirms a change to the drawing (an Enter in a text: the same step in which `wfile` runs). It does not play on redraw, on dragging, on opening the drawing or in the simulation. Equals 1 if the drawing has that sound and 0 if not (no error), and it can be used inside a function or a library: `if(choca; play("explosion"); 0)`. Browsers only allow sound after a tap or a key press. |  |  |

## Drawing values

Names that a formula can read. They always equal what the drawing has at that moment.

| Function | What it does | Example | Gives |
|---|---|---|---|
| `D1`, `A1`, `R1`, `O1` | Named dimensions: distance, angle (in radians), radius and diameter. The name can be changed. |  |  |
| `p12.x`, `p12.y` | Coordinates of a point. |  |  |
| `l3.len` (`l3.L`), `l3.ang` | Length of a line and its angle (from its start to its end, in radians). |  |  |
| `c1.r`, `c1.d`, `c1.x`, `c1.y` | Radius, diameter and center of a circle. |  |  |
| `a2.r`, `a2.x`, `a2.y` | Radius and center of an arc. |  |  |
| `k1.L` (`k1.len`), `k1.area` | Perimeter of a contour group (the sum of its elements) and its area, which only exists if the elements form a closed chain. |  |  |
| `x:…` | Variables of the texts, read from top to bottom and from left to right. |  |  |
| `t` | Time, in actuators and graphs. |  |  |
| `MR1`, `ML1`, `MR1.v` | In graphs: the displacement of an actuator (also `.d`) and its velocity. |  |  |
| Reserved | They cannot be used as a dimension or variable name: the functions and constants in this list and `j` (the imaginary unit). `t`, `ω`, `θ` and `α` are free names; in an actuator and in a graph that simulates, `t` is time. |  |  |

---

[Index](README.md) · [7. Text and calculation](07-texto-y-calculo.md)
