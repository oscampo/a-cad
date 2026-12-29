# Motor propio: Gmsh y GetDP para el navegador

Experimental. `femsolve` **todavía usa** el motor de onelab.info (`tools/onelab-web`). Esta receta compila uno propio,
con dos programas separados: Gmsh hace la malla y GetDP resuelve. A-CAD solo les pasaría archivos y argumentos.

```sh
tools/motor/compilar.sh ~/motor-acad
node tools/motor/probar.mjs ~/motor-acad/salida
```

Pide Linux (en Windows, WSL), Python 3, CMake, make, curl y unos 4 GB de disco. Las versiones están fijas en el script.

## Diferencias con el motor de onelab.info

| | onelab.info | propio |
| --- | --- | --- |
| Licencia del conjunto | AGPL 3 o posterior | GPL |
| Tamaño | 57 MB (17.8 comprimido) | 25 MB (8.1 comprimido) |
| Cómo se llama | función interna de su app web | línea de comandos |

- GetDP va sin la biblioteca de Gmsh. Por eso la malla se entrega en el formato 2.2 (`-format msh2`), y no funcionan
  `GmshRead`, `Field[]` ni las demás operaciones de GetDP que la necesitan. A-CAD no las escribe.
- Gmsh va sin OpenCASCADE, sin gráficos y sin Blossom: no hay sólidos ni mallas de solo cuadriláteros.

## Licencia

Los programas compilados **no** tienen la licencia MIT de A-CAD. Gmsh, GetDP y UMFPACK (de SuiteSparse) son GPL 2 o posterior.
El script se detiene si encuentra código AGPL. Los demás componentes (PETSc, SLEPc, Eigen, MathEx…) llevan su propia licencia.
**No publiques los binarios** sin entregar el texto de la GPL, los avisos de cada componente y el código fuente exacto:
las versiones que fija `compilar.sh`, junto con el script.
