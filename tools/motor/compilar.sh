#!/bin/bash
# Compila Gmsh y GetDP para el navegador, como dos programas aparte y sin la app web de ONELAB.
# Uso: tools/motor/compilar.sh [carpeta de trabajo]   (por defecto ~/motor-acad; pide unos 4 GB y Linux)
# Deja gmsh/ y getdp/ con su .js y su .wasm en <carpeta>/salida. Los pasos y las opciones de PETSc siguen la receta oficial,
# contrib/webapp/build.sh de Gmsh. Lo que ya está hecho no se repite.
set -euo pipefail
AQUI=$(cd "$(dirname "$0")" && pwd)
T=${1:-$HOME/motor-acad}; mkdir -p "$T/src"; T=$(cd "$T" && pwd); N=$(nproc)
EMSDK_V=7.0.5 GMSH_V=af186b72b GETDP_V=ae72e96c PETSC_V=3.26.1 SLEPC_V=3.26.1 SS_V=7.14.1

baja() { # nombre, url, sha256 (- si el servidor arma el archivo cada vez: ahí lo fija el commit)
  [ -f "$T/src/$1" ] || { curl -fL --retry 3 -o "$T/src/$1.parte" "$2"; mv "$T/src/$1.parte" "$T/src/$1"; }
  [ "$3" = - ] || echo "$3  $T/src/$1" | sha256sum -c -
}
baja emsdk.tgz https://codeload.github.com/emscripten-core/emsdk/tar.gz/refs/tags/$EMSDK_V -
baja gmsh.tgz https://gitlab.onelab.info/gmsh/gmsh/-/archive/$GMSH_V/gmsh-$GMSH_V.tar.gz -
baja getdp.tgz https://gitlab.onelab.info/getdp/getdp/-/archive/$GETDP_V/getdp-$GETDP_V.tar.gz -
baja petsc.tgz https://web.cels.anl.gov/projects/petsc/download/release-snapshots/petsc-$PETSC_V.tar.gz a4dc46c1b4403545ac2274741ce10801366c4a9a7b2683b678d18f6663b93496
baja f2c.tgz https://web.cels.anl.gov/projects/petsc/download/externalpackages/f2cblaslapack-3.8.0.q2.tar.gz 12fa8d5001e313aeeea22eb2054883f59e3e3c656f11129f31abb02ddbf8ad60
baja slepc.tgz https://gitlab.com/slepc/slepc/-/archive/v$SLEPC_V/slepc-v$SLEPC_V.tar.gz -
baja suitesparse.tgz https://codeload.github.com/DrTimothyAldenDavis/SuiteSparse/tar.gz/refs/tags/v$SS_V -
baja lapack.txt https://raw.githubusercontent.com/Reference-LAPACK/lapack/v3.8.0/LICENSE -
for a in emsdk gmsh getdp petsc; do
  [ -d "$T/$a-src" ] || { mkdir "$T/$a-src.parte"; tar xzf "$T/src/$a.tgz" -C "$T/$a-src.parte" --strip-components=1; mv "$T/$a-src.parte" "$T/$a-src"; }
done

cd "$T/emsdk-src"; ./emsdk install $EMSDK_V; ./emsdk activate $EMSDK_V
set +u; source ./emsdk_env.sh > /dev/null 2>&1; set -u
unset FC F77 F90 || true # SuiteSparse no puede usar un Fortran del equipo
EX="-fwasm-exceptions" # Gmsh y GetDP avisan sus errores con excepciones
LK="$EX -sALLOW_MEMORY_GROWTH=1 -sMAXIMUM_MEMORY=4GB -sSTACK_SIZE=8MB -sINVOKE_RUN=0 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sEXIT_RUNTIME=0"

# Gmsh: DEFAULT=0 deja por fuera todo lo opcional, y con eso los módulos AGPL (BoundaryLayers, discreteCADModeler, DualMesh,
# NonConformalRefinement, webapp) y Blossom, que solo se puede usar dentro de Gmsh. Tampoco lleva OpenCASCADE ni gráficos.
if [ ! -f "$T/gmsh/gmsh.wasm" ]; then
  mkdir -p "$T/gmsh"; cd "$T/gmsh"
  emcmake cmake "$T/gmsh-src" -DCMAKE_BUILD_TYPE=Release -DDEFAULT=0 -DENABLE_MESH=1 -DENABLE_PARSER=1 -DENABLE_POST=1 \
    -DENABLE_ONELAB=1 -DENABLE_EIGEN=1 -DENABLE_MATHEX=1 -DENABLE_OPENMP=0 \
    -DCMAKE_C_FLAGS="$EX" -DCMAKE_CXX_FLAGS="$EX" -DCMAKE_EXE_LINKER_FLAGS="$LK"
  emmake make -j"$N" gmsh
fi

# PETSc con SLEPc, SuiteSparse (UMFPACK es el solver directo de GetDP) y BLAS/LAPACK pasado a C
P="$T/petsc"
if [ ! -f "$P/lib/libslepc.a" ]; then (
  cd "$T/petsc-src"; export PETSC_DIR=$PWD PETSC_ARCH=arch-wasm
  python3 ./configure --prefix="$P" --with-cc=emcc --with-cxx=em++ --with-fc=0 --with-ranlib=emranlib --with-ar=emar \
    --with-shared-libraries=0 --with-mpi=0 --with-batch --with-debugging=0 --COPTFLAGS="-O2 $EX" --CXXOPTFLAGS="-O2 $EX" \
    --CFLAGS="$EX" --CXXFLAGS="$EX" --LDFLAGS="$EX" --with-x=0 --with-ssl=0 --with-pthread=0 --with-openmp=0 \
    --with-scalar-type=complex --known-sdot-returns-double=0 --known-snrm2-returns-double=0 --with-make-np="$N" \
    --download-f2cblaslapack="$T/src/f2c.tgz" --download-suitesparse="$T/src/suitesparse.tgz" --download-slepc="$T/src/slepc.tgz" \
    --download-suitesparse-cmake-arguments="-DCMAKE_TOOLCHAIN_FILE=$EMSDK/upstream/emscripten/cmake/Modules/Platform/Emscripten.cmake -DSUITESPARSE_USE_FORTRAN=OFF -DCMAKE_C_FLAGS='$EX' -DCMAKE_CXX_FLAGS='$EX'"
  sed -i 's|^#define PETSC_HAVE_SYS_PROCFS_H 1|/* #undef PETSC_HAVE_SYS_PROCFS_H */|' $PETSC_ARCH/include/petscconf.h
  sed -i 's|-lamd|-lamd -lcolamd -lccolamd -lcamd -lbtf -lsuitesparseconfig|g' $PETSC_ARCH/lib/petsc/conf/petscvariables $PETSC_ARCH/lib/pkgconfig/PETSc.pc
  make all; make install
); fi

# GetDP sin la biblioteca de Gmsh: por eso la malla se le entrega en el formato 2.2 (gmsh -format msh2)
if [ ! -f "$T/getdp/getdp.wasm" ]; then
  mkdir -p "$T/getdp"; cd "$T/getdp"
  PETSC_DIR=$P PETSC_ARCH= SLEPC_DIR=$P emcmake cmake "$T/getdp-src" -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_FIND_ROOT_PATH_MODE_LIBRARY=BOTH -DCMAKE_FIND_ROOT_PATH_MODE_INCLUDE=BOTH -DDEFAULT=0 -DENABLE_KERNEL=1 \
    -DENABLE_PETSC=1 -DENABLE_SLEPC=1 -DENABLE_NR=1 -DENABLE_BLAS_LAPACK=0 -DENABLE_FORTRAN=0 -DENABLE_GMSH=0 \
    -DCMAKE_C_FLAGS="$EX" -DCMAKE_CXX_FLAGS="$EX" -DCMAKE_EXE_LINKER_FLAGS="$LK"
  emmake make -j"$N" getdp
fi

for x in gmsh getdp; do mkdir -p "$T/salida/$x"; cp "$T/$x/$x.js" "$T/$x/$x.wasm" "$T/salida/$x/"; done
# Las licencias viajan con los binarios
L="$T/salida/licencias"; mkdir -p "$L/gmsh-contrib"
cp "$T/gmsh-src/LICENSE.txt" "$L/Gmsh.txt"; cp "$T/gmsh-src/CREDITS.txt" "$L/Gmsh-creditos.txt"
cp "$T/getdp-src/LICENSE.txt" "$L/GetDP.txt"; cp "$T/getdp-src/CREDITS.txt" "$L/GetDP-creditos.txt"
cp "$T/petsc-src/LICENSE" "$L/PETSc.txt"
tar xzOf "$T/src/slepc.tgz" "slepc-v$SLEPC_V/LICENSE.md" > "$L/SLEPc.txt"
tar xzOf "$T/src/suitesparse.tgz" "SuiteSparse-$SS_V/LICENSE.txt" > "$L/SuiteSparse.txt"
tar xzOf "$T/src/suitesparse.tgz" "SuiteSparse-$SS_V/CHOLMOD/SuiteSparse_metis/LICENSE.txt" > "$L/METIS.txt"
cp "$T/src/lapack.txt" "$L/LAPACK.txt"; cp "$AQUI/GPL-3.txt" "$L/GPL-3.txt"
E="$T/emsdk-src/upstream/emscripten"; cp "$E/LICENSE" "$L/Emscripten.txt"
cp "$E/system/lib/libc/musl/COPYRIGHT" "$L/musl.txt"; cp "$E/system/lib/libcxx/LICENSE.TXT" "$L/LLVM.txt" # bibliotecas de C y C++
for d in eigen MathEx tinyobjloader; do
  find "$T/gmsh-src/contrib/$d" -maxdepth 1 -type f \( -iname '*licen*' -o -iname 'COPYING*' \) | while read -r f; do cp "$f" "$L/gmsh-contrib/$d-$(basename "$f")"; done
done
printf '\xEF\xBB\xBF' > "$L/LEEME.txt" # sin esta marca, un .txt servido por GitHub Pages sale con los acentos dañados
cat >> "$L/LEEME.txt" <<FIN
Gmsh y GetDP compilados para el navegador con tools/motor/compilar.sh de https://github.com/oscampo/a-cad, sin modificar su código.
Son dos programas aparte de A-CAD, que tiene licencia MIT. Gmsh es © 1997-2026 C. Geuzaine y J.-F. Remacle; GetDP, © 1997-2026
P. Dular y C. Geuzaine, Universidad de Lieja. Los dos y UMFPACK son GPL 2 o posterior. Como también llevan partes con licencia
Apache 2.0, el conjunto se distribuye con la GNU General Public License, versión 3 o posterior (GPL-3.txt), sin ninguna garantía.
Los demás archivos de esta carpeta son los avisos de cada componente.

Código fuente exacto, con el script que los compila: https://github.com/oscampo/a-cad/releases (versiones «motor-…»).
También en el sitio de cada proyecto:
- Gmsh $GMSH_V: https://gitlab.onelab.info/gmsh/gmsh/-/tree/$GMSH_V
- GetDP $GETDP_V: https://gitlab.onelab.info/getdp/getdp/-/tree/$GETDP_V
- PETSc $PETSC_V: https://gitlab.com/petsc/petsc/-/tree/v$PETSC_V
- SLEPc $SLEPC_V: https://gitlab.com/slepc/slepc/-/tree/v$SLEPC_V
- SuiteSparse $SS_V: https://github.com/DrTimothyAldenDavis/SuiteSparse/tree/v$SS_V
- f2cblaslapack 3.8.0.q2: https://web.cels.anl.gov/projects/petsc/download/externalpackages/
- Emscripten $EMSDK_V: https://github.com/emscripten-core/emscripten
FIN
! cat "$T"/salida/*/*.wasm | grep -aqi affero || { echo 'El motor trae código AGPL.'; exit 1; }
ls -l "$T"/salida/*
