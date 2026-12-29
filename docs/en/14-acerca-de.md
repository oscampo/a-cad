<!-- es: 70dc172b33 -->
# 14. About

Which solver solves the constraints, which libraries the app uses, and where the version history is.

[← 13. Known limits](13-limites-conocidos.md) · [Index](README.md)

---

## Solver and libraries

**Solver.** **PlaneGCS** solves the constraints. It is the 2D geometric solver (the program that computes the constraints) of the *Sketcher* module of **FreeCAD**. Its original code is by **Konstantinos Poulios** (© 2011, part of the FreeCAD project, LGPL license).

**Package.** The app uses PlaneGCS compiled to WebAssembly through the **@salusoft89/planegcs** package (v1.3.0). It is a wasm build and a JavaScript wrapper by **Salusoft89**, licensed LGPL-2.0-or-later.

**Links.**

- PlaneGCS: [github.com/Salusoft89/planegcs](https://github.com/Salusoft89/planegcs)
- FreeCAD: [freecad.org](https://www.freecad.org)

**Other components.** **Lucide** icons (ISC license) and bundling with **Vite** (MIT license).

**Licenses.** The A-CAD code is under the MIT license. The license text of each included library is in [third-party licenses](../../public/licencias.txt).

## Splines in PlaneGCS

Splines are **native cubic B-splines of PlaneGCS**. Each spline point lies on its knot. The poles (the control points of the curve) are auxiliary unknowns of the solver. The drawn curve is the same one the solver solves.

**Exact relationships.** The solver solves the point on spline (`point_on_bspline`) and the tangencies with lines, circles and arcs (`angle_via_point_and_param`) exactly.

**Open splines.** In an open spline, a midpoint constraint between poles expresses zero curvature at the ends.

## Version history

The detail of each version is in [CHANGELOG.md, the change history](https://github.com/oscampo/a-cad/blob/main/CHANGELOG.md). The full manual is in [the docs/ folder of the repository](https://github.com/oscampo/a-cad/tree/main/docs).

---

[← 13. Known limits](13-limites-conocidos.md) · [Index](README.md)
