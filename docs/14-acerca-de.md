# 14. Acerca de

Qué solver resuelve las restricciones, qué bibliotecas usa la app y dónde está el historial de versiones.

[← 13. Límites conocidos](13-limites-conocidos.md) · [Índice](README.md)

---

## Solver y bibliotecas

**Solver.** **PlaneGCS** resuelve las restricciones. Es el solver geométrico 2D (el programa que calcula las restricciones) del módulo *Sketcher* de **FreeCAD**. Su código original es de **Konstantinos Poulios** (© 2011, parte del proyecto FreeCAD, licencia LGPL).

**Paquete.** La app usa PlaneGCS compilado a WebAssembly mediante el paquete **@salusoft89/planegcs** (v1.3.0). Es un build wasm y un envoltorio JavaScript de **Salusoft89**, con licencia LGPL-2.0-or-later.

**Enlaces.**

- PlaneGCS: [github.com/Salusoft89/planegcs](https://github.com/Salusoft89/planegcs)
- FreeCAD: [freecad.org](https://www.freecad.org)

**Otros componentes.** Íconos **Lucide** (licencia ISC) y empaquetado con **Vite** (licencia MIT).

**Licencias.** El código de A-CAD tiene licencia MIT. El texto de la licencia de cada biblioteca incluida está en [licencias de terceros](../public/licencias.txt).

## Splines en PlaneGCS

Los splines son **B-splines cúbicos nativos de PlaneGCS**. Cada punto del spline queda sobre su nudo. Los polos (los puntos de control de la curva) son incógnitas auxiliares del solver. La curva dibujada es la misma que resuelve el solver.

**Relaciones exactas.** El solver resuelve de forma exacta el punto sobre spline (`point_on_bspline`) y las tangencias con líneas, círculos y arcos (`angle_via_point_and_param`).

**Splines abiertos.** En un spline abierto, una restricción de punto medio entre polos expresa la curvatura nula en los extremos.

## Historial de versiones

El detalle de cada versión está en [CHANGELOG.md, el historial de cambios](https://github.com/oscampo/a-cad/blob/main/CHANGELOG.md). El manual completo está en [la carpeta docs/ del repositorio](https://github.com/oscampo/a-cad/tree/main/docs).

---

[← 13. Límites conocidos](13-limites-conocidos.md) · [Índice](README.md)
