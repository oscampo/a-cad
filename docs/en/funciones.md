# Functions and operators

Everything a formula accepts, in Dimensions, Texts (`x:…` and `expr=`), actuators and Graphs. Each example shows what it gives; all are checked against the app's engine in the automated tests (`test/funcref.test.mjs`). How formulas, variables and the reading order work is explained in [6. Dimensions](06-cotas.md) and [7. Text and calculation](07-texto-y-calculo.md).

[Index](README.md) · [7. Text and calculation](07-texto-y-calculo.md)

---

## Operators

They work in Dimensions, Texts (`x:…` and `expr=`), actuators and Graphs.

- **`+ - * /`**: Addition, subtraction, multiplication and division. You can also write `÷` to divide. Between two vectors, `·` computes the dot product (`dot`) and `×` the cross product (`cross`); see below. Example: `2+3*4`. Gives: `14`.

- **`^` (`**`)**: Power: `a^b` is a raised to b. Example: `2^10`. Gives: `1024`.

- **Implicit**: A number followed by a parenthesis, π or a name is multiplied by it, without writing the sign. Example: `3(4+1)`. Gives: `15`.

- **`√`**: Square root of what follows. Example: `√16`. Gives: `4`.

- **`;` y `, `**: They separate the arguments of a function. With a decimal point, both work: `max(2.5, 3)`. With a decimal comma, only `;` works, because `2,5` is the number 2.5: `max(2,5; 3)`. The decimal separator is chosen in **Settings**. Example: `max(3; 8)`. Gives: `8`.

- **`< > <= >= == !=`**: They compare two values and give 1 if true, or 0 if not. You can also write `≤ ≥ ≠`. `==` and `!=` tolerate rounding.

  With a vector or a matrix they compare **element by element**, against a number or against another matrix of the same size. The result is another matrix of 0s and 1s. For example, `[1, 5, 9] > 4` gives `[0, 1, 1]`. Example: `0.1+0.2==0.3`. Gives: `1`.

- **`a and b`, `a or b`, `not a`, `a xor b`**: Logical operators. A value is true if it is not 0, and the result is 1 or 0.

  - **Vectors and matrices.** They work element by element, with another of the same size or with a number, and give a vector or matrix of 0s and 1s: `[1,1,0,1] xor [1,0,1,0]` gives `[0, 1, 1, 1]`, and `(v > 1) and (v < 5)` marks which ones meet both. With a vector there is no short-circuit (both sides are evaluated).

  - **Drawing.** With a backslash they are drawn as a symbol and calculated the same way: `\and` ∧, `\or` ∨, `\not` ¬, `\xor` ⊕. `\land \lor \lnot \wedge \vee \neg \oplus` and the characters `∧ ∨ ¬ ⊕` also work. Without a backslash they are drawn as a word.
  - **Order.** Comparison first, then `not`, `and`, and last `or` and `xor`.
  - **Short-circuit.** `and` and `or` do not calculate the second side if the first already decides the result, like the branch that `if` does not choose. That is why `n > 0 and f(n-1) > 0` can call itself.
  - **Reserved words.** They cannot be used as names.

  Example: `2>1 and not 3<2`. Gives: `1`.

- **`if(c; a; b)` (`si`)**: If the condition `c` is not 0, it gives `a`; if it is 0, it gives `b`. It only calculates the chosen branch, so the other one causes no errors (in the example, `1/0`). Example: `if(0==0; 0; 1/0)`. Gives: `0`.

- **`if(v>2; a; b)`**: With a condition that is a vector or a matrix, it chooses **element by element** and gives a vector of the same size. Each branch is a number or a vector of that size. A branch is only calculated if some element chooses it.

  This way a user function with `if` can receive a column: `s(h):if(h>3000; 0.3; 20)` and then `s(S_(:,2))`. Example: `if([1,5,3]>2; 10; 20)`. Gives: `[20, 10, 10]`.

- **`a ≈ b` (`a ~~ b`)**: Almost equal: it gives 1 if |a − b| ≤ tolerance × max(1, |a|, |b|), and 0 if not. The tolerance is 1e-12 by default and can be changed in **Settings**. It is used to compare results with rounding; `==` is still the app's equality.

  With the same tolerance, a result without units (or each element of a vector or a matrix) that is not 0 and satisfies |x| ≤ tolerance is shown as `≈0`. It is rounding noise, not an exact zero. Example: `0.1+0.2 ~~ 0.3`. Gives: `1`.

## Constants

- **`π` (`pi`)**: The constant π, 3.14159… A value that includes π is in radians. Example: `π`. Gives: `3.1416`.

- **`e`**: The constant e (Euler's number), 2.71828… Example: `e`. Gives: `2.7183`.

## Trigonometry

The angles in **calculation texts and Graphs** depend on **Settings → Angles in**:

* **Radians** (new drawings): `sin(π/2)` gives 1.
* **Degrees** (older drawings, which do not have the option): `sin(30)` gives 0.5. In degrees, an argument that includes π, or that is an angle of the drawing (an angular dimension such as `A1` or `l3.ang`), is in radians.

**Dimensions** and actuators are always in degrees. In an angular dimension in radians, everything is in radians.

- **`sin` (`sen`), `cos`, `tan`**: Sine, cosine and tangent of an angle. The angle's unit depends on the drawing option (see above). Example: `sin(30)`. Gives: `0.5`.

  If the angle includes π, it is in radians even if the drawing is in degrees. Example: `cos(π/3)`. Gives: `0.5`.

- **`sec`, `csc`, `cot`**: Secant, cosecant and cotangent. The angle is interpreted the same way as in `sin`, `cos` and `tan`. Example: `sec(60)`. Gives: `2`.

- **`asin`, `acos`, `atan`**: Inverse functions: they give the angle in degrees, or in radians if the drawing is in radians. Example: `asin(0.5)`. Gives: `30`.

- **`atan2(y; x)`**: Angle of the point (x, y), from −180 to 180 degrees. Careful: the first argument is y, not x. Example: `atan2(1; -1)`. Gives: `135`.

- **`sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`**: Hyperbolic functions and their inverses. They do not use angles, so they do not depend on degrees or radians. Example: `cosh(0)`. Gives: `1`.

- **`deg(x)`**: Converts x from radians to degrees. Example: `deg(π)`. Gives: `180`.

- **`rad(x)`**: Converts x from degrees to radians. Example: `rad(180)`. Gives: `3.1416`.

- **`sind`, `cosd`, `tand`**: Like `sin`, `cos` and `tan`, but the angle is always in degrees, whatever the drawing's mode. Example: `sind(30)`. Gives: `0.5`.

- **`asind`, `acosd`, `atand`**: Inverse functions whose result is always in degrees. Example: `atand(1)`. Gives: `45`.

## Roots, powers and logarithms

- **`sqrt` (`raiz`, `√`)**: Square root. Example: `sqrt(2)`. Gives: `1.4142`.

- **`exp`**: The constant e raised to x. Example: `exp(1)`. Gives: `2.7183`.

- **`ln`**: Natural logarithm (base e). Example: `ln(e^2)`. Gives: `2`.

- **`log` (`log10`)**: Base-10 logarithm. Example: `log(1000)`. Gives: `3`.

- **`abs`**: Absolute value. Example: `abs(-7)`. Gives: `7`.

- **`sign` (`signo`)**: Sign of the number: it gives −1 if it is negative, 0 if it is 0 and 1 if it is positive. Example: `sign(-3)`. Gives: `-1`.

- **`hypot(a; b; …)`**: Square root of the sum of the squares of the arguments: the length of a vector with those components. Example: `hypot(3; 4)`. Gives: `5`.

- **`nthroot(x; n)`**: Real n-th root of x. With a negative x and an odd n it gives a negative number, whereas x^(1/n) would give a complex number. With units: nthroot(27'm^3; 3) = 3 m. Example: `nthroot(-27; 3)`. Gives: `-3`.

- **`log2`**: Base-2 logarithm. Example: `log2(8)`. Gives: `3`.

## Rounding, minimums and maximums

- **`round(x; n)` (`redondear`)**: Rounds x to `n` decimals (to a whole number if you omit n). A value exactly halfway moves away from zero. Example: `round(2.675; 2)`. Gives: `2.68`.

- **`floor` (`piso`)**: The largest whole number less than or equal to x (rounds down). Example: `floor(-2.5)`. Gives: `-3`.

- **`ceil` (`techo`)**: The smallest whole number greater than or equal to x (rounds up). Example: `ceil(2.1)`. Gives: `3`.

- **`trunc`**: Removes the decimals: rounds toward zero. Example: `trunc(-2.7)`. Gives: `-2`.

- **`mod(a; b)`**: Remainder of dividing a by b. The result has the sign of b. Example: `mod(-7; 3)`. Gives: `2`.

- **`min(a; b; …)`, `max(a; b; …)`**: The smallest and the largest of several values. Example: `min(4; 1; 9)`. Gives: `1`.

- **`clamp(x; mín; máx)`**: Limits x to the interval from min to max: it gives min if x is smaller, max if x is larger, and x if it is between the two. Example: `clamp(15; 0; 10)`. Gives: `10`.

- **`fix`**: Removes the decimals, like `trunc`. Example: `fix(-2.7)`. Gives: `-2`.

- **`rem(a; b)`**: Remainder of dividing a by b. The result has the sign of a (`mod` has that of b). Example: `rem(-7; 3)`. Gives: `-1`.

- **`gcd(a; b)`, `lcm(a; b)`**: Greatest common divisor and least common multiple of two whole numbers. Example: `gcd(12; 18)+lcm(4; 6)`. Gives: `18`.

- **`factorial(n)`**: The factorial n! = 1·2·…·n, for a whole number n from 0 to 170. Example: `factorial(5)`. Gives: `120`.

- **`gamma(x)`**: Euler's Gamma function, Γ(x): the factorial for real numbers. On integers it equals (x−1)!, and `gamma(1/2)` is √π. It works for real x, also negative non-integers; it does not exist at 0 or at negative integers, and gives an error beyond 171. With a vector or a matrix, element by element. `gamma(…)` with parentheses is always the function; the letter γ alone (`gamma`, `γ`) is still a variable. Example: `gamma(5)`. Gives: `24`.

- **`n!`**: The factorial with its usual notation: `5!`, `(n+1)!`, `x^n/n!`. It is applied before the power (`3!^2` is 36). `!=` is still "not equal to". Example: `4!`. Gives: `24`.

- **`nchoosek(n; k)`**: Combinations of n elements taken k at a time. Example: `nchoosek(5; 2)`. Gives: `10`.

- **`time(x)`**: The clock: the seconds (with a unit of time) since 1 January 1601 at 0:00 UTC, like SMath's `time()`. The value `x` has no effect (`time(0)`). `time(0)/'day` is the days since that date; subtracting `109205` gives the Excel serial date. It changes on every calculation. It is not a reserved name: a variable of your own called `time` wins. Example: `time(0) > 0`. Gives: `1`.

- **`rand()`, `rand(n)`, `rand(n; m)`**: Uniform random numbers in [0, 1).

  - `rand()` gives one number.
  - `rand(n)` gives an n×n matrix.
  - `rand(n; m)` gives an n×m matrix (`rand(1; 200)` is a row).

  The sequence is **reproducible**: each calculation of the drawing starts from the same seed, so an output and its graph show the same values. Example: `size(rand(2; 3))`. Gives: `[2, 3]`.

- **`randn(…)`**: Like `rand`, but with a standard normal distribution (mean 0, deviation 1). For a mean μ and a deviation s: `μ + s*randn(1; n)`. Example: `numel(randn(1; 5))`. Gives: `5`.

- **`randi(imax; …)`, `randi([a, b]; …)`**: Random whole numbers from 1 to imax, or from a to b. With n and m it gives an n×m matrix. Example: `min(randi([4, 4]; 1; 3))`. Gives: `4`.

- **`rng(semilla)`, `rng("shuffle")`**: Changes the seed of `rand`, `randn` and `randi` from that point in the reading order. The new sequence is also reproducible.

  With `"shuffle"` the seed changes with every change of the drawing (and with every step of `wfile`). It is useful for a game or a simulation that must not repeat. Between changes the seed is kept, so the screen is redrawn with the same draw.

  The value of `rng` is the seed. Example: `rng(7)`. Gives: `7`.

## Vectors and matrices

They are written in square brackets. The comma separates the elements of a row, the semicolon starts another row, and decimals use a point. They are used in texts (`A:[1,2;3,4]`, `A=`); a dimension can read an element (`D1 = x_2`).

- **`[1, 2, 3]`, `[1; 2; 3]`**: Row vector and column vector. Example: `[1,2,3]^T`. Gives: `[1; 2; 3]`.

- **`[V; M]`, `[A, b]`**: Block matrices: the elements can be vectors or matrices. The comma puts the blocks side by side (with the same number of rows) and the semicolon one below the other (with the same number of columns).

  Example:

  ```
  V:[2,1]
  M:[1,3]
  F:[5;10]
  [V;M]^(-1)*F=
  ```

  Gives: `[1; 3]`.

- **`a..b;n`**: Range: `n` values from a to b, both included, in a column vector.

  Example:

  ```
  x:0..1;5
  x=
  ```

  Gives: `[0; 0.25; 0.5; 0.75; 1]`.

- **`a..paso..b`**: Range with a step: it goes from a to b without going past b. The step can be negative.

  Example:

  ```
  x:10..-3..1
  x=
  ```

  Gives: `[10; 7; 4; 1]`.

- **`x_i`, `A_(i,j)`**: Element of a vector or a matrix, counting from 1. The indices can be formulas: `x_(i+1)`.

  Example:

  ```
  A:[1,2;3,4]
  A_(2,1)=
  ```

  Gives: `3`.

- **`A_(i,:)`, `A_(:,j)`**: `A_(i,:)` is the whole row i and `A_(:,j)` the whole column j.

  Example:

  ```
  A:[1,2;3,4]
  A_(:,2)=
  ```

  Gives: `[2; 4]`.

- **`f(…)_(i,j)`, `[…]_(i,j)`**: The index can also follow a call or a written matrix. It gives the element (or the row, the column or the part) of the result, without storing it in a name first.

  Example:

  ```
  H(x,y):[2*x, y; y, 2]
  H(3,1)_(1,1)=
  ```

  Gives: `6`.

- **`^T`**: Transpose: swaps rows and columns. Example: `[1,2;3,4]^T`. Gives: `[1, 3; 2, 4]`.

- **`+ -`**: Between matrices of the same size, or between a number and each element of a matrix. Example: `[1,2]+10`. Gives: `[11, 12]`.

- **`*`**: Matrix product. With a number, it multiplies each element. Example: `[1,2;3,4]*[5;6]`. Gives: `[17; 39]`.

- **`.* ./ .^`**: They work element by element. Example: `[1,2,3].^2`. Gives: `[1, 4, 9]`.

- **Single-argument functions**: Functions of a single value (`sqrt`, `sin`…) are applied to each element of a matrix. Example: `sqrt([4,9])`. Gives: `[2, 3]`.

- **`inv(A)`, `A^(-1)`**: Inverse matrix. It warns if the matrix is singular or not square. Example: `inv([2,0;0,4])`. Gives: `[0.5, 0; 0, 0.25]`.

- **`A^n`**: Integer power of a square matrix. Example: `[1,1;0,1]^3`. Gives: `[1, 3; 0, 1]`.

- **`det`**: Determinant of a square matrix. Example: `det([1,2;3,4])`. Gives: `-2`.

- **`trace`**: Trace: sum of the diagonal. Example: `trace([1,2;3,4])`. Gives: `5`.

- **`diag`**: From a vector, the diagonal matrix; from a matrix, its diagonal. Example: `diag([1,2])`. Gives: `[1, 0; 0, 2]`.

- **`eye(n)`**: n×n identity matrix. Example: `eye(2)`. Gives: `[1, 0; 0, 1]`.

- **`rows`, `cols`, `len`**: Number of rows, number of columns and total number of elements. Example: `len([1,2;3,4])`. Gives: `4`.

- **`sum`, `prod`**: Sum and product of all the elements. Example: `sum([1,2;3,4])`. Gives: `10`.

- **`mean`, `median`**: Mean and median. Example: `median([4,1,3,2])`. Gives: `2.5`.

- **`std`, `variance`**: Sample standard deviation and variance (divided by n−1). Example: `variance([2,4,4,4,5,5,7,9])`. Gives: `4.5714`.

- **`norm`**: Euclidean norm of a vector (Frobenius norm for a matrix). Example: `norm([3,4])`. Gives: `5`.

- **`min(x)`, `max(x)`**: With a single vector: its smallest and largest element. Example: `max([4,1,9])`. Gives: `9`.

- **`cumsum`, `cumprod`**: Cumulative sum and product. Example: `cumsum([1,2,3])`. Gives: `[1, 3, 6]`.

- **`dot(a; b)`**: Dot product of two vectors. It can also be written `a · b` (or `a ⋅ b`), in any orientation except column by row (`a · bᵀ`). That case is the outer product and gives a matrix. Example: `dot([1,2,3]; [4,5,6])`. Gives: `32`.

- **`cross(a; b)`**: Cross product of two vectors of 3 elements. It can also be written `a × b`. With three vectors, `a×b×c` and `a·b×c` are ambiguous and give an error: use parentheses. Example: `cross([1,0,0]; [0,1,0])`. Gives: `[0, 0, 1]`.

- **`dist(p; q)`**: Distance between two points (vectors of the same size, with their units). Example: `dist([0,0]; [3,4])`. Gives: `5`.

## Building and reordering matrices

The functions that reorder keep the units and the complex numbers.

- **`zeros(n; m)`, `ones(n; m)`**: Matrix of zeros or ones, n×m (n×n if you give a single value). Example: `zeros(2; 3)`. Gives: `[0, 0, 0; 0, 0, 0]`.

- **`linspace(a; b; n)`**: n evenly spaced values from a to b (100 if you omit n). **It gives a row vector**, as in MATLAB.

  The range `a..b;n`, in contrast, gives a column vector. To get a column with `linspace`, use `linspace(a; b; n)^T`. Example: `linspace(0; 1; 5)`. Gives: `[0, 0.25, 0.5, 0.75, 1]`.

- **`logspace(a; b; n)`**: n values from 10^a to 10^b on a logarithmic scale (50 if n is omitted). Example: `logspace(0; 2; 3)`. Gives: `[1, 10, 100]`.

- **`numel(A)`, `size(A)`**: Number of elements (also of a vector of strings) and size [rows, columns]. Example: `size([1,2,3;4,5,6])`. Gives: `[2, 3]`.

- **`transpose(A)`**: Transpose (like A^T). Example: `transpose([1,2;3,4])`. Gives: `[1, 3; 2, 4]`.

- **`sort(v)`**: Sorts a vector from smallest to largest. Example: `sort([3,1,2])`. Gives: `[1, 2, 3]`.

- **`flip(v)`, `fliplr(A)`, `flipud(A)`**: They reverse the order: `flip` that of a vector, `fliplr` that of the columns (left-right) and `flipud` that of the rows (up-down). Example: `fliplr([1,2;3,4])`. Gives: `[2, 1; 4, 3]`.

- **`repmat(A; n; m)`**: Repeats A n times downward and m times to the right.

  With a string or a vector of strings (a list, without rows or columns) it gives n·m copies in a list: `repmat(""; 1; 24)` is 24 empty strings. Example: `repmat([1,2]; 2; 2)`. Gives: `[1, 2, 1, 2; 1, 2, 1, 2]`.

- **`reshape(A; n; m)`**: The same elements shaped as n×m, taken by columns. Example: `reshape([1,2,3,4,5,6]; 3; 2)`. Gives: `[1, 4; 2, 5; 3, 6]`.

- **`horzcat(A; B; …)`, `vertcat(A; B; …)`**: They join side by side (`horzcat`) and one below the other (`vertcat`), like `[A, B]` and `[A; B]`.

  With strings and vectors of strings they join them into a single vector of strings: `nm:horzcat(nm; "x")` makes it bigger. Example: `vertcat([1,2]; [3,4])`. Gives: `[1, 2; 3, 4]`.

- **`kron(A; B)`**: Kronecker product. Example: `kron([1,2]; [1;1])`. Gives: `[1, 2; 1, 2]`.

- **`any(v)`**: It gives 1 if some element is not 0, and 0 if all are 0. Example: `any([0,0,3])`. Gives: `1`.

- **`find(v)`**: The positions (from 1; in a matrix, by columns) of the elements that are not 0. If there are none, it gives 0.

  With a comparison, it gives which elements satisfy it: `find(v > 100)` gives the positions and `v_(find(v > 100))` the values.

  Also with text: `==` and `!=` compare a text matrix, or one of text and numbers, element by element, and a text is never equal to a number. `find(M == "[Vie]")` tells where `[Vie]` is. Example: `find([4,120,7,300] > 100)`. Gives: `[2, 4]`.

## Linear algebra

With real numbers (inv, det, linsolve and eig also with complex numbers). eig supports up to 12×12.

- **`linsolve(A; b)`**: Solves the system A·x = b and gives x. If A is not square, it solves it by least squares. Example: `linsolve([2,1;1,3]; [3;5])`. Gives: `[0.8; 1.4]`.

- **`rank(A)`**: Rank. Example: `rank([1,2;2,4])`. Gives: `1`.

- **`cond(A)`**: Condition number: the ratio between the largest and the smallest singular value. Example: `cond([1,0;0,2])`. Gives: `2`.

- **`pinv(A)`**: Pseudoinverse (works with singular or non-square matrices). Example: `pinv([1,2;2,4])`. Gives: `[0.04, 0.08; 0.08, 0.16]`.

- **`eig(A)`**: Eigenvalues, in a column. They are complex if there are complex ones. Example: `eig([2,1;1,2])`. Gives: `[1; 3]`.

  Example: `eig([0,1;-1,0])=`. Gives: `[-1j; 1j]`.

## Differences, cumulative sums and integrals

- **`diff(v)`**: Differences between consecutive elements. Example: `diff([1,4,9,16])`. Gives: `[3, 5, 7]`.

- **`cummax(v)`, `cummin(v)`**: Running maximum and minimum. Example: `cummax([1,3,2,5,4])`. Gives: `[1, 3, 3, 5, 5]`.

- **`mode(v)`**: The most frequent value (with a tie, the smallest). Example: `mode([1,2,2,3,3])`. Gives: `2`.

- **`trapz(x; y)`, `cumtrapz(x; y)`**: Integral of data by trapezoids (`trapz`) and its cumulative integral (`cumtrapz`). With a single vector, the step between data is 1. Example: `trapz([0,1,2]; [0,1,4])`. Gives: `3`.

- **`integral(expr; x; a; b)`**: Numerical (adaptive) integral of an expression with the variable x, between a and b. As in `fzero`, the variable is named. With units: those of expr times those of x.

  It can also be written `int_0^3 x^2 dx` (drawn as ∫). The differential closes the integrand and names the variable. They can be nested: `int_0^2 int_0^x y dy dx`. Example: `integral(x^2; x; 0; 3)`. Gives: `9`.

- **`sumatoria(expr; k; a; b)`, `productoria(expr; k; a; b)`**: The sum (`sumatoria`) or the product (`productoria`) of expr with k = a, a+1, …, b. The limits are whole numbers without units. An empty sum is 0 and an empty product is 1.

  - **Notation.** It can also be written `sum_(k=1)^8(k^2)` and `prod_(k=1)^n(k)`, which are drawn as Σ and Π. The summand goes in parentheses.
  - **Index.** Inside, k also works as an index: `sum_(i=1)^3(v_i)`. The index can be called `j`.
  - **Matrices.** The terms can be **vectors or matrices**. The sum is the matrix sum and the product is the matrix product in the order of k (for example, Sylvester's formula with `\sum` and `\prod`).

  Example: `sum_(k=1)^8(k^2)`. Gives: `204`.

## Interpolation and polynomials

A polynomial is the vector of its coefficients, from highest degree to lowest: [1, 0, -2] is x² − 2.

- **`interp1(xs; ys; x)`**: Linear interpolation in a table: `xs` are the x values, `ys` the y values, and x is a number or a vector. It keeps the units of ys.

  Outside the table it gives ⚠. With `interp1(xs; ys; x; "extrap")` it extrapolates with the first or the last segment. Example: `interp1([0,1,2]; [0,10,40]; 1.5)`. Gives: `25`.

- **`interp1` with `"spline"`**: **Cubic interpolation** (spline, as in MATLAB): a smooth curve that passes through all the points of the table, with continuous first and second derivatives. With 3 points it is the parabola through them. It also accepts `"extrap"`.

  To graph it, use a dense x vector: `tt:0..0.01..6` and the series `interp1(xs; ys; tt; "spline") vs tt`. Example: `interp1([0,1,2,3]; [0,1,8,27]; 1.5; "spline")`. Gives: `3.375`.

- **`polyval(p; x)`**: Value of the polynomial p at x. Example: `polyval([1,0,-2]; 3)`. Gives: `7`.

- **`roots(p)`**: Roots of the polynomial, in a column. They are complex if there are complex ones. The coefficients go **from the highest degree to the lowest**, as in MATLAB.

  SMath's `polyroots` takes them the other way round (from the constant term to the highest degree). With a vector written that way, use `roots(flip(p))`. Example: `roots([1,-6,11,-6])`. Gives: `[3; 2; 1]`.

  Example: `roots([1,0,1])=`. Gives: `[1j; -1j]`.

- **`polyfit(x; y; n)`**: Polynomial of degree n that best fits the data, by least squares. Example: `polyfit([0,1,2]; [1,3,5]; 1)`. Gives: `[2, 1]`.

- **`conv(p; q)`**: Product of two polynomials. Example: `conv([1,1]; [1,-1])`. Gives: `[1, 0, -1]`.

- **`polyder(p)`, `polyint(p)`**: Derivative and integral of the polynomial. The integral has constant 0. Example: `polyder([1,2,3])`. Gives: `[2, 2]`.

## Custom functions

They are defined in a text and used in outputs, variables and dimensions. They can call other functions and themselves.

- **`f(x):…`**: Function of one parameter.

  Example:

  ```
  f(x):x^2+1
  f(3)=
  ```

  Gives: `10`.

- **`g(a; b):…`**: Several parameters, separated by `;` or `,`.

  Example:

  ```
  g(a; b):a*b+1
  g(2; 5)=
  ```

  Gives: `11`.

## Complex numbers

`j` is the imaginary unit: `3+4j`. A number can also take the suffix: `2.5j` or `2.5i` (the letter `i` alone is still a variable).

* **Roots and logarithms.** The root of a negative number gives a complex number: `sqrt(-4)` is `2j` and `ln(-1)` is `πj`. A negative base with a non-integer exponent also gives a complex number.
* **What accepts them.** Operations, powers, functions (`sin`, `exp`, `ln`, `sqrt`…), matrices (`inv`, `det`, product) and units (an impedance in Ω).
* **Comparing.** With complex numbers you can only compare with `==` and `!=`.
* **Where a real number is needed.** A dimension, a graph or the condition of an `if` need a real number: `abs`, `angle`, `real` or `imag` give one.

- **`abs(z)`**: Modulus of the complex number. Example: `abs(3+4j)`. Gives: `5`.

- **`angle(z)`**: Argument of the complex number, in degrees or radians depending on the drawing. Example: `angle(1+1j)`. Gives: `45`.

- **`real(z)`, `imag(z)`**: Real and imaginary part. Example: `real((1+2j)*(3-1j))`. Gives: `5`.

  Example: `imag((1+2j)*(3-1j))`. Gives: `5`.

- **`conj(z)`**: Conjugate: z·conj(z) = |z|². Example: `real((3+4j)*conj(3+4j))`. Gives: `25`.

## Strings

A string is text between quotation marks: `"Cumple"`. The “ ” quotation marks of the iPad work, and `""` inside a string is a quotation mark.

* **Joining and comparing.** Strings are joined with `+` and compared with `==` and `!=`.
* **Numbers.** `num2str` converts a number into a string, with its unit.
* **Vectors of strings.** `["a", "b"]` is a vector of strings, and `v_2` is the second one.
* **Result.** In the result they are shown between typographic quotation marks.

For a check message: `if(σ<Sy, "Cumple", "No cumple")`.

- **`num2str(x; n)`, `string(x)`**: A number as text, with its unit and as the app shows it. If you give n, it uses n fixed decimals. With `num2str(x; "exacto")` it gives the text that `str2num` reads back as is: 15 digits, strings in quotes, matrices, units (`5'mm`) and radians (`'rad`). Example: `"Tensión: " + num2str(210.254'MPa)=`. Gives: `“Tensión: 210.254 MPa”`.

- **`sprintf(formato; …)`**: Gives a string with the given format: %d, %f, %.2f, %e, %g, %s and %%. Numbers go without units: divide by the unit you want (`F/1'kN`). Example: `sprintf("%.1f kN"; 12.345)=`. Gives: `“12.3 kN”`.

- **`str2double(s)`**: The number written in a string. It only accepts a number: `"3.25"`, `"-2e3"`. Example: `str2double("3.25")*2`. Gives: `6.5`.

- **`str2num(s)`**: Calculates the string as an expression, as in MATLAB. It can be a number, a calculation, a matrix or a quantity with units, and it can use variables and functions defined **earlier** in the drawing. If it is not understood, it gives ⚠ with the reason. To read only a number, use `str2double`. Example: `str2num("2+3")*2`. Gives: `10`.

- **`eval(s)`**: Runs the string as instructions (like `seq`) and gives the value of the last step. The steps are separated with `;` and `a:2` defines a local variable. It sees the variables defined **earlier**.

  - **Definitions.** `eval("q:[1,2;3,4]")` gives the matrix, but `q` is not defined in the drawing. To keep it, use `M:eval(s)`. With `eval(s; 1)` the variables the text assigns stay in the drawing, as members of the definition that called it (`test:eval("test_{b}:10"; 1)` leaves `test_{b}`): they hold from there on, including ones that already existed, and are removed if that definition is redefined. Only in a definition, not in an output with `=`.
  - **Values.** A trailing `=` asks for the value, as in a text: `eval("q_(2,2)=")` is `q_(2,2)`.
  - **Files and sound.** It can use `wfile`, `rfile` and `play`. `str2num`, which is for expressions only, cannot.

  Example: `eval("a:2; a*3")`. Gives: `6`.

- **`strcat(a; b; …)`**: Joins strings, like +. Example: `strcat("A"; "-"; "CAD")=`. Gives: `“A-CAD”`.

- **`fieldnames(o)`**: Returns the attribute names of an instance as a column vector of strings. Type `o.` to choose an attribute or method.

- **`typeof(x)`, `isa(x; "tipo")`**: `typeof` says what arrived in a function. It gives `"number"`, `"string"`, `"strings"`, `"matrix"` or `"complex"`; a drawing object (`"point"`, `"line"`, `"circle"`, `"arc"`, `"ellipse"`, `"spline"`, `"contour"`, `"group"`); a text (`"text"`) or a dimension (`"dimension"`).

  `isa` gives 1 if the value is of that type and 0 if not. For an elliptical arc, `typeof` gives `"ellipse"`, the same as for the full ellipse. That is why you should ask for `"earc"` first: `isa(x; "earc")` gives 1 only for an elliptical arc.

  They work with `varargin`: `if isa(varargin_1; "line"): …`. Example: `typeof("a")=`. Gives: `“string”`.

- **`%class Nombre(a; b=0):`, `withattr(o; "a"; v)`, `append(o; "a"; v)`, `obj(…)`, `objprop(…)`, `objcheck(…)`, `objinh(…)`, `objstr(…)`**: A **value class**: `%class Pelota(p; v; g=9.81):` declares the attributes (those with `=` and a value are optional and go last) and creates the constructor `Pelota(p; v)`. Below it, indented, go its **methods** (`Pelota.update(self; dt):` and its body) and its **derived attributes** (`Pelota.energia:` and its body, computed when the instance is created and read as `o.energia`). An instance is **immutable** (`o0:Pelota(2; 3)`, `o0.p` is 2, `typeof(o0)` gives `"Pelota"`). A method receives the instance (`self.p`) and returns another one: it is called `o1:o0.update(0.5)` (or `Pelota.update(o0; 0.5)`) and leaves `o0` as it was; calls chain (`o0.update(1).update(1).p`) and an attribute can also be read from the result of a call: `Pelota.update(o0; x).p` (in a graph: `Pelota.update(o0; x).p vs x`). `withattr(o; "p"; 5)` gives a copy with that attribute changed (derived ones are recomputed). `append(o; "color"; "gris")` gives a copy with a **new** attribute that the class does not declare (it fails if it already exists: to change it, `withattr`); it travels with the instance (`withattr`, inheritance, `==`, displayed text). A class may declare no attributes: `% class Caja:`, created with `Caja()`. Two instances are compared with `==` and `!=`: same class and every attribute equal. Attributes can be numbers, matrices, strings or other instances (`w.q.k`). **Inheritance**: `%class Dog(name; sound) extends Animal:` (the child repeats the parent's attributes and may add others). It inherits the parent's methods and derived attributes; `d.speak()` uses `Dog.speak` if it exists and `Animal.speak` otherwise; a child calls the parent's with `Animal.speak(self)`; `isa(d; "Animal")` is true and `typeof(d)` gives `"Dog"`. **Operators**: `a+b` calls `Clase.add(a; b)`; likewise `sub` (`-`), `mul` (`*`), `div` (`/`), `pow` (`^`) and `neg` (the minus sign); with `2+f` it calls `Clase.radd(2; f)` (also `rsub`, `rmul`, `rdiv`). **Own text**: a method `Clase.str(self):` that gives a string defines how the instance is displayed. **In a library** (alias `UV`), a class travels whole with its methods and its parent: `UV.Vec(3; 4)`, `a.modulo`, `a.add(a)`; the instance carries the full name of its class (`typeof(a)` gives `"UV.Vec"`). `obj`, `objprop`, `objcheck`, `objinh` and `objstr` are what `%class` builds; they are not used directly.

- **`list(a; b; …)`, `push(L; o)`**: A **list of instances** of classes (`%class`), immutable like them. `list()` is an empty list and `push(L; o)` gives another with `o` at the end (`L` does not change; with several: `push(L; a; b)`).

  Read them with `numel(L)`, `L_(i)` (also `L_(end)`) and `L_(i).atributo`. Inside a function, `L_(i):o` replaces an instance (or adds one with i = numel+1). **Vectorized**: `L.x` is the column vector with the attribute `x` of each instance (numbers with the same unit, or strings), so `L.y vs L.x` can be graphed; and `L.metodo(args)` calls the method on each instance and joins the results (instances into another list, numbers into a column vector, strings into a vector of strings). `==` compares lists element by element and `typeof(L)` gives `"list"`.

  **Saving them**: `num2str(o; "exacto")` of an instance or a list gives the text of its constructor (with the attributes added by `append`); save it with `wfile(num2str(L; "exacto"); datos)` and recover it with `L:str2num(rfile(datos))`, with the classes defined in the drawing.

- **`UnknownFun(región; unidad; tipo)`**: The unknown function of a finite element model, for **Export to ONELAB** (File and export chapter): what is sought at each point of a named region (a fill or a group), or of several, `[Aire; Sustrato]`. The unit is written with a 1, one per component. It is defined like this: `u:UnknownFun(Barras; [1'mm; 1'mm])` or `v:UnknownFun(Aire; 1'V)`. The type is optional: `"edge"` or `"region"`.

- **`TestFun(incógnita)`**: The test function of an unknown: the arbitrary function that multiplies each term of the equation. It is defined like this: `w:TestFun(u)`.

- **`κ(θ)`, `γ(u; θ)`**: The curvature of a beam and its shear strain, inside the equation or a result of a model: `M::E_{a}*I_{z}*κ(θ)'(N*m)`. `θ` is the rotation of the section and `u`, the displacement. They follow the line, at any angle.

- **`RegionFun([regiones]; [valores])`**: A value that changes from one region to another, for example the material: `k:RegionFun([Aire; Sustrato]; [ε_{0}; 9.8*ε_{0}])`. It takes one value per region.

- **`InfiniteShell(aro; R1; R2)`**: A ring that stands for everything beyond it, up to infinity. It is a fill between two circles with the same center, with radii `R1` and `R2`: `Inf:InfiniteShell(Aro; 4'cm; 6'cm)`. It is used as one more region.

- **`Steady(ec)`, `Harmonic(ec; f)`, `Transient(ec; [t0; t1]; dt)`, `Modes(ec; n)`, `Iterate(paso; tol; máx)`**: How the equation of a model is solved: without changes in time, at one frequency, step by step in time, the first `n` natural modes, or repeating until the result changes less than `tol` (for nonlinear equations). A list of equations is solved together: `Steady([E1; E2])`. A list of steps, one after the other: `[Steady(E1); Steady(E2)]`.

- **`FEModel(paso; condiciones; resultados; escala; origen)`**: Puts together what is exported to ONELAB: `m:FEModel(Steady(Ec); [c1; c2]; [N; u(B)]; 1/10)`. The first argument says how the equation is solved: `Steady(Ec)` or, for example, `Transient(Ec; [0; 10's]; 1's)`. The equation, the conditions and the results are formulas (`c1::u(A) == 0`). If any of them uses `x` or `y`, the point they are measured from goes at the end: `FEModel(…; 1/10; O)`. What is badly written gives ⚠ in the formula that causes it.

  `UnknownFun`, `TestFun`, `FEModel` and the other model objects only work on the right side of a definition, not inside another expression. If your drawing already has a class, a function or a variable with one of those names, yours wins.

- **`error("mensaje")`**: Stops the calculation with that message. It is used to validate what a function receives: `else: error("solo se admite T, L o R")`. The message is marked in the text, with the name of the function.

- **`traces(valor; "etiqueta")`**: Gives the same value and leaves a row in the **Trace** panel (the "Trace" button in the status bar) with the label and the value. Useful to see values inside a script or a function without changing the result: `y:traces(x^2; "y")`. It records up to 500 rows of the drawing's calculation; in graphs and simulations it only gives the value. Example: `traces(2+3; "suma")+1`. Gives: `6`.

- **`upper`, `lower`, `strtrim`, `reverse`**: They change the string to upper case (`upper`) or lower case (`lower`), remove the spaces at its ends (`strtrim`) or reverse it (`reverse`). Example: `upper("abc")=`. Gives: `“ABC”`.

- **`strrep(s; viejo; nuevo)`, `replace(s; viejo; nuevo)`**: They replace every occurrence of "viejo" with "nuevo". Example: `strrep("a-b-c"; "-"; "+")=`. Gives: `“a+b+c”`.

- **`isempty(s)`**: Gives 1 if the string is empty, or if all those of a vector of strings are. A number or a vector is never empty. Example: `isempty("")`. Gives: `1`.

- **`strsplit(s; sep)`, `strjoin(v; sep)`**: `strsplit` splits a string into a vector of strings (at spaces if you do not give sep). `strjoin` joins the strings of a vector back together, with sep between them. Example: `strjoin(strsplit("a,b,c"; ","); " | ")=`. Gives: `“a | b | c”`.

- **`strlength(s)`**: Number of characters. Example: `strlength("hola")`. Gives: `4`.

- **`contains`, `startsWith`, `endsWith`**: They give 1 if the string contains the pattern (`contains`), starts with it (`startsWith`) or ends with it (`endsWith`). Example: `contains("hola mundo"; "mun")`. Gives: `1`.

- **`strfind(s; patrón)`**: The positions (from 1) where the pattern appears. If it does not appear, it gives 0. Example: `strfind("abcabc"; "bc")`. Gives: `[2, 5]`.

- **`strcmp(a; b)`, `strcmpi(a; b)`**: They give 1 if the strings are equal. `strcmpi` does not distinguish upper case from lower case. Example: `strcmpi("Abc"; "aBC")`. Gives: `1`.

- **`extractBefore`, `extractAfter`, `extractBetween`**: They give what comes before (`extractBefore`) or after (`extractAfter`) a pattern or a position, or between two (`extractBetween`). Example: `extractAfter("x=10"; "=")=`. Gives: `“10”`.

  With two numbers, `extractBetween` gives what is between those positions, inclusive. Example: `extractBetween("abcdef"; 2; 4)=`. Gives: `“bcd”`.

## Programs

Steps in order and loops inside a formula.

* **Local variables.** Inside, `s:valor` assigns a **local** variable: it is valid only in that formula, it does not create document variables and does not change the ones outside.
* **Writing.** They can be written on several lines, with indentation, and they are drawn as written.
* **Limit.** A loop has a limit of 100 000 turns and 1.5 s. If it goes over, it warns instead of freezing the app.

- **`seq(a; b; …; r)`**: Does the steps in order and gives the value of the last one. Example: `seq(a:2; b:a^2; a+b)`. Gives: `6`.

- **`for(i; inicio..fin; cuerpo)`**: Repeats the body with i = start, start+1, … up to end. If end &lt; start, it does not repeat it at all. It gives what the last turn gave (0 if there was none).

  - **With a step.** Use `inicio..paso..fin`, for example `0..0.1..1`. With a negative step it goes down: `10..-1..1`.
  - **With a vector.** Instead of the range, i takes each element.
  - **Variables.** It is a piece of an expression: what it assigns inside is local to it and does not create drawing variables. To take it out, hand it over with `seq(…; resultado)` (`a:seq(for(i; 2..n; a_i:A_(i,i-1)); a)`) or write a `%` block with `for i in …:`.

  Example:

  ```
  suma2(n):seq(s:0; for(i; 1..n; s:s+i^2); s)
  suma2(10)=
  ```

  Gives: `385`.

- **`while(condición; cuerpo)`**: Repeats the body while the condition holds. For several steps in the body, use `seq(…)`. Example: `seq(k:0; while(k^2<50; k:k+1); k)`. Gives: `8`.

- **`break()`, `continue()`**: Inside a `for` or a `while`, `break()` leaves the loop and `continue()` moves on to the next turn. In a script they are written alone on their line: `break`, `continue`. Example: `seq(s:0; for(i; 1..10; seq(if(i > 3; break(); 0); s:s + i)); s)`. Gives: `6`.

- **`return(x)`**: Ends the function (or the script) with the value x, without going on. In a script, it is written `return x`. Example: `seq(return(5); 7)`. Gives: `5`.

- **`v_i:valor`, `A_(i,j):valor`, `A_(2..3,1):valor`, `A_(:,2):[…]`**: Assigns an element, or a range of rows and columns, of a vector or a matrix inside a program. It works on a local copy: the document variable does not change outside. It also works with strings and with cells of different types. Inside the index, `:` is everything and `end` is the last one.

  - **Value.** One value for all the cells of the range, or one of the same shape (a vector works in a row or a column).
  - **Growing.** An index beyond the end enlarges the matrix: `A_(end+1,1):x` adds a row. The new cells are 0, or empty strings in a vector of strings (or if the drawing asks for it with the checkbox of the matrix editor). It is useful for building a vector in a `for`: if the variable did not exist or has a single element, it grows as a column.
  - **Text.** A text in a numeric matrix leaves it with cells of different types.
  - **Units.** A numeric target with units does not receive another quantity. A vector of zeros without units takes the units of the first value.

  Example: `seq(p:[1,2,3]; p_2:7; sum(p))`. Gives: `11`.

## Drawing from a script

A calculation text can **draw**. `point`, `line` and `circle` create points, lines and circles, and each one returns the **name** of what it creates (a string). With that name, the other functions refer to it.

* **Who is in charge.** The script governs what it generates. Its points are fixed and update themselves when the variables the script reads change. You can put dimensions and relations on them, but you cannot move, trim or delete them by hand. To change them, change the call, or switch the text to **Manual execution**.
* **Names.** A name is local to the text that draws. From another text you use the **variable** that holds it, without quotation marks: `s1:line(p5, pto2)`. In a spline, and between quotation marks, the name is still local to the text.
* **Manual execution.** It is a checkbox in the properties of **any** text, and it works as a **switch for automatic execution**: when checked, the text does not run by itself (it calculates and defines nothing), which is useful to keep two versions of the same thing, such as two `ec1::…`, and leave the one you want active. The text stays in a frame with a ▶ button. If it **draws**, it only draws when you press it (with a **hollow** ▶). If it **only calculates or defines**, pressing ▶ **leaves it executed**: the ▶ becomes **filled** and the frame solid, and what the text defines and calculates applies across the whole file (graphs and results that depend on it are recalculated, and it is saved with the file). Another manual text that defines the same names, such as the other `ec1::…`, stops applying. Clearing or re-checking the box resets it. What it draws is **free**: normal elements, in a new group, with no links to the script. They can be moved, deleted and constrained, and they are not regenerated. Each press adds another group; it does not replace the previous one. When you tick the checkbox, what the text was already drawing live is released as it is, with its dimensions and constraints.
* **User functions.** A function of yours can also draw. It is called by assigning the result: `r:f(x)` (a statement with "=" only shows and does not draw). `r` is what the function returns, and what it creates inside is read as `r.pa`, `r.pb`…, with the name of its local variable. `r.pa` is the point and `r.pa.x` its coordinate. It also works as an argument: `line(r.pa; q)`. Local numbers (`w`) do not come out: they remain local.
* **Your own points.** A point of the drawing (`p5`) or a generated one is passed as an argument, and inside, the function reads `p.x` and `p.y`. It also works as an end of a line, an arc or a spline, or as the center of a circle: `line(p5; pto2)`. If you move it, what is drawn follows it (with an arc, its two ends must stay at the same distance from the center).
* **Properties.** The variable that holds what you draw has the same properties as the drawing's elements: `p.x`, `p.y` on a point; `l.L` (or `l.len`) and `l.ang` on a line; `c.r`, `c.d`, `c.x`, `c.y` on a circle; `r`, `x`, `y` on an arc. They are calculated from what the script asked for (they are not read from the drawing) and are valid further down in the reading order. If a variable has the same name as a drawing element (`p1`), the variable wins.
* **Dimensions.** A dimension between two generated things becomes a reference dimension. If the text reads a reference dimension that measures what the text itself draws, there is a loop: the app warns and leaves what was generated as it was.
* **Removing.** If you remove a call, what it drew disappears.
* **Identifying.** When you select something generated, the status bar says which text it comes from (tap it to see it) and the text is highlighted.

As always in the reading order, the script goes above or to the left of what reads it.

- **`point(x; y)`, `point("A"; x; y)`**: Creates a point at (x, y), in drawing units, and returns its name. The point is fixed.

  - **Without a label.** The point is named like the variable you assign it to: `a:point(10; 5)` is the point "a". If a statement creates several (a `for`, a function), the first one gets that name and the others "a#2", "a#3"…
  - **With a label.** The name is the one you write.
  - **Scope.** The name is local to the text.

  Example:

  ```
  a:point(10; 5)
  a=
  ```

  Gives: `“a”`.

- **`line(a; b)`, `line(a; b; "eje")`**: A line between two points already created with `point`, given by their name or by the variable that holds them. The line type is optional ("eje", "oculta"…); without it, the line is continuous. The same text can also carry a weight (`fino`, `normal`, `grueso`) and a color (`#rrggbb`), in any order: `"continua fino"`, `"eje #dc2626"`. The same applies to `circle`, `arc`, `ellipse`, `earc` and `spline`. Example: `line("A"; "B")=`. Gives: `“A-B”`.

- **`circle(c; r)`, `circle(c; r; "oculta")`**: A circle centered on the point c (created with `point`) with radius r. The line type is optional. Example: `circle("A"; 4)=`. Gives: `“o(A)”`.

- **`arc(c; a; b)`**: An arc centered on the point c with ends a and b (created with `point`), from a to b counterclockwise. a and b must be at the same distance from c, which is the radius. The line type is optional. Example: `arc("O"; "A"; "B")=`. Gives: `“arc(O,A-B)”`.

- **`ellipse(c; a; b)`**: An ellipse with center c. The point a is the end of axis 1 and the point b is on axis 2 (its distance to axis 1 is the semi-minor axis). All three are points created with `point`. The line type is optional. Example: `ellipse("C"; "A"; "B")=`. Gives: `“ellipse(C,A,B)”`.

- **`earc(c; a; b; p1; p2)`**: The elliptical arc of that ellipse that goes from p1 to p2 counterclockwise. p1 and p2 must be on the ellipse; if not, the app warns. The line type is optional. Example: `earc("C"; "A"; "B"; "P"; "Q")=`. Gives: `“earc(C,A,B,P,Q)”`.

- **`spline(["A", "B", "C"])`**: A spline through the named points (at least 2), created with `point`. A second text, "cerrado", closes it (at least 3 points); another text gives the line type: `spline(["A", "B", "C"]; "cerrado"; "eje")`. Example: `spline(["A", "B", "C"])=`. Gives: `“spline(A,B,C)”`.

- **`contour(l1; a1; l2)`**: Groups the given elements as a **contour**: variables that hold a line, an arc, an ellipse or a spline drawn by the script (at least 2). A loose text is the name of the group: `k:contour(ab; bc; cd; da; "perfil")`. It is assigned like the other functions: `k:contour(…)`.

  - **By elements.** It is defined by the **elements** and not by the points, because several elements can pass between two points (a line and an arc) and the same point can be in more than one contour.
  - **Generated.** The group is generated like what it groups. If you change the elements of the call, its members change. If you remove the call, the group is dissolved and its elements are left loose.
  - **Warnings.** If an element was not drawn, or is already in another group, the app warns.

  Example:

  ```
  ab:line("A"; "B")
  bc:line("B"; "C")
  contour(ab; bc)=
  ```

  Gives: `“contour(2)”`.

  A rectangle that depends on w and h: change them and it redraws.

  Example:

  ```
  w:40
  h:30
  p1:point(0; 0)
  p2:point(w; 0)
  p3:point(w; h)
  p4:point(0; h)
  s1:line(p1; p2)
  s2:line(p2; p3)
  s3:line(p3; p4)
  s4:line(p4; p1)=
  ```

  Gives: `“p4-p1”`.

## Equations

They are solved numerically (Levenberg-Marquardt): from an initial value it looks for the value that satisfies the equation. With several roots it gives the one closest to the initial value. If it does not find one, it warns.

`fzero` solves an equation inside any formula. `solve` solves a system and goes alone on a line of a text ending in `=`. Its complete rules, including goals on the drawing, are in [Reading order](07-texto-y-calculo.md#reading-order) in Text and calculation.

- **`fzero(ecuación; x; inicial)`**: The value of x that satisfies the equation. The equation is written with `==` (`x^2 == 2`) or as an expression that equals 0 (`x^2-2`). The initial value carries the units of x; if you omit it, it uses the value of x at that point, or 1. Example: `fzero(x^2 == 2; x; 1)`. Gives: `1.4142`.

  With units: the force that gives a moment of 30 kN·m with an arm of 2 m (in kN). Example: `fzero(F*2'm == 30'kN*'m; F; 1'kN)/(1'kN)`. Gives: `15`.

- **`ode(derivadas; t; [estados]; [iniciales]; a; b)`**: Solves a system of **differential equations** y′ = f(t, y) between a and b. It is numerical, with an adaptive step and a relative tolerance of 10⁻⁶. For now all values are real numbers without units.

  Arguments, in this order:

  - **derivadas** (derivatives). A vector with one expression per state, in the same order as *estados*: `[v; -x]`. With a single state, one expression is enough. They are written with the independent variable and the names of the states, as in `fzero`, and they can use the drawing's variables and functions. Each one must give a finite number.
  - **t.** The name of the independent variable (for example, time), not a value. It must be different from the names of the states.
  - **estados** (states). The name of the state, or a vector with the names of all of them: `[x; v]`. They are the unknowns.
  - **iniciales** (initial values). The value of each state at t = a: a number, or a vector of the same size and in the same order as *estados*.
  - **a and b.** The ends of the interval, with a less than b. The integration starts at a with the initial values.

  The output is a matrix with one row `[t, y₁, y₂, …]` per instant: the first column is t and the others are the states, in their order. By default it has 201 rows (200 equal segments).

  A higher-order equation is written as a system: `x″ = −x` are the states `[x; v]` with the derivatives `[v; -x]`. Example: `ode(-y; t; y; 1; 0; 1; 2)`. Gives: `[0, 1; 0.5, 0.6065; 1, 0.3679]`.

- **`ode(…; n)`, `ode(…; n; parada)`**: Two optional arguments that go after b:

  - **n.** The number of equal segments of the output, a whole number from 1 to 100000. The output has n + 1 rows. If you omit it, n is 200.
  - **parada** (stop). A condition with t and the states, such as `h<=0`. The integration ends at the first instant where it holds, and the last row of the output is that instant. To give *parada* you must give n first.

  If the derivative cannot be calculated at a point (for example, outside a table), the step is made smaller. If there is no way to continue, it warns at which t.

  The rows are graphed as columns: `S_(:,2) vs S_(:,1)`.

- **`odesolve([ecuaciones]; [condiciones]; [y(t); …]; a; b)`**: The same as `ode`, with the equations **written as on paper**. For now all values are real numbers without units. It takes almost the same time as `ode`, which remains the explicit form.

  Arguments, in this order:

  - **ecuaciones** (equations). A vector with one equation per unknown function: `[x''(t) == -x(t)]`. Each one has a single `==`. The derivative takes the prime **before** the parenthesis: `v'(t)`, and `x''(t)` is the second derivative. It is the same as `deriv(v(t), t)`, `deriv(x(t), t, 2)` and `deriv(deriv(x(t), t), t)`. The prime **after** the parenthesis is a unit: `x(t)'m` is x(t) in meters. An equation can mix the derivatives of several functions: they are linear in them and are solved numerically at each step, so your functions and tables work.
  - **condiciones** (conditions). A vector with the initial conditions: `[x(0) == 1; x'(0) == 0]`. Each one is written `y(a) == valor`, or `y'(a) == valor` for a derivative. All of them are at the instant where the interval starts (a). One is needed for each state: a first-order equation needs the value of the function, and a second-order one also needs that of its derivative.
  - **incógnitas** (unknowns; optional). The unknown functions, each with its variable: `[h(t); v(t)]`. All of them use the same variable, with a name different from the functions'. The output has **only those unknowns, in the order you give**: `[t, h, v]`. You can also ask for their derivatives: `[r(t); θ(t); r'(t); θ'(t)]` gives `[t, r, θ, r', θ']`. If you leave it out, `odesolve(ecuaciones; condiciones; a; b)`, they are deduced from the equations: they are the `nombre(variable)` whose name does not exist in the drawing, in the order they appear.
  - **a and b.** The ends of the interval, with a less than b.

  After b you can give, as in `ode`, the number of segments n and a stop condition with the unknowns (`h(t)<=0`). The output is a matrix with one row per instant: `[t, incógnitas…]`. With the list of unknowns, only the ones you asked for, in your order: `[r(t); θ(t)]` gives `[t, r, θ]`. Without the list, all the states, in the order the functions appear: `[t, r, r', θ, θ']`.

  A higher-order equation turns into first order by itself (with its derivatives as states): `x''(t) == -x(t)` gives `[t, x, x']` without the list and `[t, x]` with `[x(t)]`.

  An equation or a condition can be the **name of a formula** defined earlier. With `Ec1::m*v'(t) == …` and `C1::h(0) == h_{0}`, `odesolve([Ec1; Ec2]; [C1; C2]; …)` works. They can be mixed with the ones written there. Example: `odesolve([y'(t) == -y(t)]; [y(0)==1]; [y(t)]; 0; 1; 2)`. Gives: `[0, 1; 0.5, 0.6065; 1, 0.3679]`.

- **`solve(ec1; ec2; x; y)=`**: Solves a system. The expressions with `==` are the equations and the loose names are the unknowns (at least as many equations as unknowns). Each unknown is defined earlier with its initial value, which fixes its unit.

  The output shows the solution and, from that line on, each unknown has the value of its solution. If it does not find one, it gives ⚠: try other initial values.

  Example:

  ```
  x:1
  y:1
  solve(x+y==10; x-y==2; x; y)=
  x*y=
  ```

  Gives: `24`.

  A nonlinear system: two numbers with product 12 and sum 7. With other initial values it can give the other solution (a = 3, b = 4).

  Example:

  ```
  a:2
  b:2
  solve(a*b==12; a+b==7; a; b)=
  a=
  ```

  Gives: `4`.

  With units: a force times an arm give 30 kN·m, and the force is 3 kN for each meter of the arm.

  Example:

  ```
  F:1'kN
  L:1'm
  solve(F*L==30'kN*'m; F==3*L*'kN/'m; F; L)=
  L/(1'm)=
  ```

  Gives: `3.162`.

- **`solve([ec1; ec2], [x; y])=`**: The same with two column vectors, one with the equations and one with the unknowns. It is useful for a large system that does not fit on one line. The output is a vector `[x=…; y=…]`. With a decimal comma: `solve([ec1 | ec2]; [x | y])=`.

  Example:

  ```
  x:1
  y:1
  solve([x+y==3; x-y==1], [x; y])=
  x=
  ```

  Gives: `2`.

## Symbolic calculation

A line that ends in `==` is calculated **symbolically** and drawn with **≡**: the result is a formula, not a number. `=` still gives the number, with the values at that point.

* **Variables.** Variables that already have a value stay as symbols (`a*x^2` gives `a·x²`), so the result holds even if they change.
* **Checking.** Before it is shown, each result is **checked with numbers** at several points. If it does not match the expression, ⚠ appears instead of a doubtful result.
* **Engine.** The engine (Compute Engine) is downloaded the first time it is used (about 2 MB; while it arrives, the output shows "…"). After that it works offline.
* **Angles.** With "Angles in degrees", sin, cos and tan receive degrees here too (the derivative of sin(x) carries π/180).

- **`expr==`**: Simplifies: it gives the symbolic result of the expression. Example: `(x^2-1)/(x-1)==`. Gives: `x+1`.

- **`deriv(expr; x)`, `deriv(expr; x; n)`**: Derivative with respect to x. It is drawn as d/dx. `n` is the order, from 0 to 50 (order 0 is the expression itself), and it can be a drawing variable.

  - **Formula.** With `==` it gives the formula of the derivative.
  - **Value.** With `=` it gives its value at the value x has at that point, with the units of the expression divided by those of x. Up to order 4 it is calculated with finite differences (numerical). From there on, the exact symbolic derivative is evaluated at the point, because finite differences lose one or two digits per order.

  Example: `deriv(x^2*y; x)==`. Gives: `2*x*y`.

- **`f'(x)`, `f''(x)`**: The derivative of a function of yours `f` with one parameter, when you have not defined an `f'` of your own (if you define it, yours wins, as always with primes).

  - `f'(2)=` is its value at 2 and `f'(x)==` the formula.
  - `f''`, `f'''`… are the derivatives of order 2, 3…
  - It is equivalent to `deriv(f(x); x; n)`. The argument can be an expression: `f'(2*x)==` differentiates f and evaluates it at 2x.

  With several parameters, use `deriv`.

  Example:

  ```
  f(x):x^3
  f'(2)=
  ```

  Gives: `12`.

  The value of the derivative at x = 3.

  Example:

  ```
  x:3
  deriv(x^2; x)=
  ```

  Gives: `6`.

  Second derivative. Example: `deriv(x^3; x; 2)==`. Gives: `6*x`.

  Of a function of the document: its formula is used. With `g(x):deriv(f(x); x)==` the formula of g is the derivative (exact, and calculated only once).

  Example:

  ```
  f(x):x^3
  g(x):deriv(f(x); x)==
  g(2)=
  ```

  Gives: `12`.

- **`integral(expr; x)`, `int(expr)dx`**: Indefinite integral (without the constant). It is drawn as ∫ … dx. It is only calculated with `==`, because it has no numerical value. If it has no symbolic form (such as ∫ sin(x)/x), it gives ⚠: use the integral with limits instead, which is numerical. Example: `int(x*e^x)dx==`. Gives: `x*e^x-e^x`.

  With limits and `==`: the exact value (with `=`, the numeric one). Example: `int_0^1(x^2)dx==`. Gives: `1/3`.

- **`expand(expr)`, `factor(expr)`**: Expands and factors an expression. They only work with `==`. Example: `factor(x^2-5*x+6)==`. Gives: `(x-3)*(x-2)`.

  Example: `expand((x+1)^2)==`. Gives: `x^2+2*x+1`.

- **`[…]==`**: Vectors and matrices: each element is calculated on its own, and each one is checked in addition to the whole result. Useful for the gradient or the Hessian. With `H(x; y):[…]==` the formula of H is the exact matrix, and `H(x; y)_(1; 2)==` is one of its elements.

  - **Operations.** Matrix operations work (`+ - *`, `.* ./ .^`, `^T`, `A^n` with n a whole number, blocks), and so do one-value functions on a matrix (`sin([x, y])`).
  - **Calculus.** `deriv`, `integral`, `expand` and `factor` work.
  - **Reordering, adding or multiplying.** `transpose`, `diag`, `trace`, `sum`, `prod`, `mean`, `cumsum`, `dot`, `cross`, `kron`, `reshape`, `repmat`, `fliplr`, `horzcat`, `polyval`, `conv`, `polyder`, `polyint`, `size`… work.
  - **Also work.** `det` (up to 6×6), `inv` and `A^(-n)` (up to 4×4), `linsolve` with a square A, `norm`, `dist`, `variance`, `std`, `eig` (up to 2×2) and `roots` (up to degree 2).
  - **Only with numbers.** Those that sort or compare (`max`, `sort`, `rank`…) and those that create (`eye`, `zeros`, `linspace`).

  Example:

  ```
  f(x;y):x^2*y
  [deriv(f(x;y); x), deriv(f(x;y); y)]==
  ```

  Gives: `[2*x*y, x^2]`.

- **`"texto"==`**: A string is an **opaque symbol**: it is operated on like a letter and not like the number it may look like (`"1"` is not 1, so `a*"1"` is not simplified to a). It is used to carry text cells of a matrix through symbolic calculation.

  With a string in the expression, units are treated as symbols (the string could carry any unit). Without strings, adding different quantities gives the reason (`a'm+2*b`). Example: `[a,"2";3,4]*["1";b]==`. Gives: `[a*“1”+“2”*b; 3*“1”+4*b]`.

- **Programs**: A program (`seq`, `for`, `while`, `if`, or a function written with %) is also calculated with `==`. Its variables hold formulas, not numbers.

  - **Indices.** `x_k` with k = 2 is the symbol x_2, and `m_(j,k):…` fills a matrix.
  - **Functions.** A function that is a program receives its values as formulas: `Hesse(f(x))==` differentiates the formula of f. With `f::…` (symbolic assignment), you write `Hesse(f)==`.
  - **Conditions.** The limits of `for` and the conditions of `if` and `while` must be computable with numbers. The conditions accept `and`, `or`, `not` and `xor`.

  Example:

  ```
  n:2
  f(x):x_1^2*x_2
  grad(f):seq(for(k; 1..n; g_k:deriv(f; x_k)); g)
  grad(f(x))==
  ```

  Gives: `[2*x_1*x_2; x_1^2]`.

- **`solve(ec; x)==`**: Symbolic solving: it gives the solutions as formulas, without assigning anything. With `=`, `solve` is the numerical one. It also solves systems: `solve(ec1; ec2; x; y)==`, or with two vectors: `solve([ec1; ec2], [x; y])==`, which answers with a vector `[x==…; y==…]`. Example: `solve(sigma==M*c/I; I)==`. Gives: `M*c/σ`.

## Data between drawings

They store a value to read it later or from another drawing. The data live in this browser, on this device: File → Data shows, exports and imports them.

They are written when a change to the drawing is confirmed, not while dragging or during the simulation. `rfile` always reads what is stored. So, with `c:rfile(n)` and `wfile(c+1; n)`, each change adds 1 and the last stored value is seen.

- **`wfile(valor; Nombre)`**: Stores the value in the data file *Name* and gives 1. The value can be a number with its unit, a vector, a matrix, a matrix with cells of different types, or a string.

  The name is not evaluated: it is that of a variable (its value does not matter, nor whether it exists) or a string with an extension, `"datos.txt"`. The file is text with A-CAD syntax and a decimal point: `12'kN`, `[1, 2; 3, 4]'mm`, `"texto"`, `["id", "L"; 1, 5'mm]` (each cell with its unit).

  Example:

  ```
  a:12'kN
  wfile(a; MiVariable)=
  ```

  Gives: `1`.

- **`rfile(Nombre)`**: The value stored with `wfile`, with its units: `q:rfile(MiVariable)` gives 12 kN. If there is no data with that name, it gives ⚠.

- **`rfile(Nombre; inicial)`**: What is stored or, if there is not yet any data with that name, *inicial* (which is only calculated then): useful for getting started, `c:rfile(n; 0)`. It is an A-CAD extension. Example: `rfile(NoExiste; 42)`. Gives: `42`.

- **`importData(nombre; d_dec; d_arg; d_col; r_1; r_2; c_1; c_2; f)`**: Reads a file from the **Data** folder (a CSV, a PRN or text with columns; it is imported in File → Data) as a matrix, a vector (a row or a column) or a number (one cell).

  The parameters go in this order. Those that are 0 can be left out at the end.

  - *nombre*: the file, a string.
  - *d_dec*: `"."` or `","` (0: the drawing's).
  - *d_arg*: `";"` or `","`, that of the expressions in the file (0: the drawing's). It cannot be the decimal separator.
  - *d_col*: what separates the columns (0: spaces; `"\t"` is the tab). A cell between quotation marks or between `$` is not split.
  - *r_1*, *r_2*, *c_1*, *c_2*: first and last row and column that are read, from 1 (0: from the first or up to the last). This is how a header is skipped.
  - *f*: 0 numbers; 1 expressions (`"texto"`, `$matemáticas$`, a calculation such as `2*3`, with units); 2 mixed (a number is a number, `"texto"` and `$…$` as in 1, and any other text goes as is).

  If there is text and numbers (or different units), the result is a matrix with cells, which is sliced like any matrix (`M_(2..end;2)`). If everything is text in a row or column, it is a vector of strings. The expressions are calculated on their own, without the drawing's variables. The data change with File → Data.

- **`entered(nombre)`**: Gives 1 in the step started by an Enter on the text that defines *name* (in in-place editing, also if you did not change it) and 0 in any other step: opening the drawing, moving something, editing another text. It is used to run a command when it is confirmed: `wfile(si(entered(orden); hacer(x; orden); x); Estado)`. Example: `entered(x)`. Gives: `0`.

- **`simend()`, `simend("nombre")`**: Gives 1 only in the step that runs when a simulation reaches its end time, and 0 in any other step. With a name, only for the simulation controller with that name; without a name, for any. Use it to carry on with what comes after the simulation: `if(simend("reloj"); play("alarma"); 0)`. That step is like the one that confirms a change: it runs `wfile` and `play`, with the drawing in its final state (before it goes back to how it was).

  Stopping by hand, a warning from the mechanism, step back, the loop (↻), the back-and-forth (⇄) and moving the bar do not trigger it. Example: `simend()`. Gives: `0`.

## Sounds

Audio files from the device's data folder. In File → Data… they are imported with a name, tried out, exported and deleted. When imported they are reduced (one channel, 16 kHz, 8 bits): about 16 KB per second.

The drawing carries embedded the sounds it names between quotation marks, `play("nombre")`, and restores them when it is opened if they are missing. A name built with a variable does not travel with the drawing.

- **`play("nombre")`**: Plays the drawing's sound with that name, once, in the step that confirms a change to the drawing (an Enter in a text: the same step in which `wfile` runs). It gives 1 if the drawing has that sound and 0 if not, without an error.

  It does not sound when redrawing, dragging, opening the drawing or while the simulation runs; when it ends it does, in its final step, with `if(simend(); play("alarma"); 0)`. It can be used inside a function or a library: `if(choca; play("explosion"); 0)`. Browsers only let sound play after a tap or a key press.

## Drawing values

Names that a formula can read. They always equal what the drawing has at that moment.

- **`D1`, `A1`, `R1`, `O1`**: Named dimensions: distance, angle (in radians), radius and diameter. The name can be changed.

- **`p12.x`, `p12.y`**: Coordinates of a point.

- **`l3.len` (`l3.L`), `l3.ang`**: Length of a line and its angle (from its start to its end, in radians).

- **`c1.r`, `c1.d`, `c1.x`, `c1.y`**: Radius, diameter and center of a circle.

- **`a2.r`, `a2.x`, `a2.y`**: Radius and center of an arc.

- **`k1.L` (`k1.len`), `k1.area`**: Perimeter of a contour group (the sum of its elements) and its area, which only exists if the elements form a closed chain.

- **`x:…`**: Variables of the texts, read from top to bottom and from left to right.

- **`t`**: Time, in actuators and graphs.

- **`MR1`, `ML1`, `MR1.v`**: In graphs: the displacement of an actuator (also `.d`) and its velocity.

- **Reserved**: They cannot be used as a dimension or variable name: the functions and constants in this list and `j` (the imaginary unit). `t`, `ω`, `θ` and `α` are free names; in an actuator and in a graph that simulates, `t` is time.

---

[Index](README.md) · [7. Text and calculation](07-texto-y-calculo.md)
