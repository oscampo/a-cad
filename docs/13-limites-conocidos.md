# 13. Límites conocidos

Aquí está lo que la app todavía no hace o hace solo con condiciones. Léelo antes de un trabajo grande.

[← 12. Atajos de teclado](12-atajos-de-teclado.md) · [Índice](README.md) · [14. Acerca de →](14-acerca-de.md)

---

## Elipses y splines

- **Elipse**: la ![Elipse](icons/ellipse.svg) elipse no admite intersecciones ni tangencia con splines. Al recortar o extender, los cruces de una elipse con un spline u otra elipse se calculan sobre la curva dibujada. Es una aproximación muy cercana, no exacta.
- **Tangencia con un spline**: puede no converger si el punto de contacto empieza muy lejos de la solución. La app lo empieza en el punto más cercano.

### Spline recortado

Un spline recortado conserva su número de puntos. Los reparte a distancias iguales sobre lo que queda. Si el corte lo parte en dos, los reparte según la longitud de cada trozo. Se parece mucho al original, pero no es idéntico.

- **Pocos puntos**: si el spline tiene pocos puntos y con ellos se apartaría de la curva (más de 0,1 % de su tamaño), la app agrega los necesarios.
- **Relaciones o puntos fijos**: si el spline tiene relaciones, o alguno de sus puntos está fijo o lo usa otro elemento, los puntos no se mueven. La app solo agrega unos pocos junto al corte.

## Solver y restricciones

- **Copias**: las copias de una matriz circular y las simetrías no cargan al solver. Un punto que solo es copia de otro se calcula de su fuente después de resolver. El solver tiene memoria fija: 128 MB, o menos si el dispositivo no puede reservarlos. Un dibujo muy grande puede agotarla, y antes de llegar a eso cada resolución puede tardar varios segundos. Si le pones otra restricción a un punto copia, o lo usas en una curva con relaciones (punto sobre spline, tangencia), vuelve a ser incógnita y cuenta contra ese tope.
- **Sin solución**: si el solver no converge o hay restricciones en conflicto, la app deshace la acción y muestra un aviso.

## Dibujo, acotar y copias

- **Punto medio como imán**: solo se ofrece en líneas, no en arcos, elipses ni splines. Tampoco se ofrece en líneas muy cortas en pantalla.
- **Acotar**: no puedes acotar un spline contra un arco o círculo, porque el spline no tiene centro. La distancia entre dos líneas paralelas no lleva signo.
- **División en partes iguales**: en arcos y círculos, no deja restricción de igual ángulo.
- **Matrices**: las cotas angulares de una matriz circular no se editan a mano, y hay que rehacer la matriz. La distancia de una matriz lineal sí se edita.

## Capas

Las ![Capas](icons/layers.svg) [capas](10-estilo-capas-y-vista.md#capas) solo agrupan elementos (visibilidad y capa actual). No tienen color ni tipo de línea propios.

Un punto que forma parte de un elemento sigue la capa de ese elemento. Para cambiar la capa de una selección completa, hazlo elemento por elemento desde su ventana de propiedades.

Una restricción o cota que une un elemento visible con uno oculto también se oculta mientras la capa esté apagada.

## Gráficas con simulación en Chrome del iPad

Calcular una gráfica que simula el mecanismo (por ejemplo `p41.y vs p41.x` con actuadores) puede cerrar la página en Chrome del iPad. En Safari, en PC y en el celular funciona.

**Lo observado.** Con el dibujo de prueba `prueba-simulaciones.json`, si la página se cerró mientras calculaba, al reabrirla las gráficas quedan «en pausa», con un aviso del avance alcanzado. Volver a calcular (un toque sobre la gráfica) puede fallar otra vez, cada vez, con el dibujo guardado automáticamente. El mismo archivo abierto desde [GitHub](11-archivo-y-exportacion.md#github) ([Abrir](11-archivo-y-exportacion.md#guardar--abrir)) carga sin problema.

**Lo que no falla.** Mover o redimensionar la gráfica, y hacer pan o zoom, no fallan, porque no recalculan.

**Causa.** Aún no está confirmada.

**Mientras tanto.** Abre el archivo desde GitHub en lugar de reabrir el guardado automático, o usa Safari.

---

[← 12. Atajos de teclado](12-atajos-de-teclado.md) · [Índice](README.md) · [14. Acerca de →](14-acerca-de.md)
