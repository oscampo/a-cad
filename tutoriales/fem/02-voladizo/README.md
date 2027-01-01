# P02 · ¿Cuándo importa el cortante?

[Modelo de A-CAD](P02.acad) · [Lectura en PDF](P02.pdf)

## Recorrido de prueba

1. Abre el dibujo en A-CAD con Archivo → Abrir. El primer cálculo nuevo puede requerir conexión para descargar el motor. Espera a que las soluciones indiquen 1.
2. Cambia la altura h de 100 a 200 mm en la primera página. La flecha de Timoshenko baja de 0,40312 a 0,05156 mm. La parte de la flecha atribuible al cortante sube del 0,774 % al 3,026 %. Recupera h = 100 mm.
3. En la segunda página, cambia 125 por 150 en la lista de alturas. Comprueba que la cuarta fila y sus puntos en ambas gráficas se actualicen. Mantén seis valores positivos. El eje de alturas muestra de 40 a 260 mm y el de esbeltez de 3 a 22. Restablece 125.
4. En la tercera página prueba 100 y 101 mm en la variable de diseño. Para comprobar tu elección por FEM, copia la altura elegida en h en la primera página. Las dos entradas son independientes para conservar el caso de referencia mientras ensayas.

## Referencia para quien dirige el laboratorio

La magnitud de la carga puntual es 1 kN y la longitud es 1 m. Se adoptaron b = 50 mm, E = 200 GPa, ν = 0,30 y factor de cortante 5/6 para una sección rectangular. El empotramiento impide el desplazamiento transversal y el giro. El modelo escalar omite el movimiento axial. La carga apunta hacia abajo y se informa la magnitud de la flecha.

La flexión aporta PL³/(3EI) con I = bh³/12. El cortante aporta PL/(κGA), donde κ = 5/6, A = bh y G = E/[2(1+ν)]. Al dividir la segunda contribución por la primera se obtiene C/(L/h)² con C = 3(1+ν)/5. El porcentaje de cortante de la flecha total es 100C/[(L/h)²+C]. El umbral didáctico del 1 % se alcanza en L/h = √(99C) ≈ 8,787. Depende del material, la sección, la carga y los apoyos.

### Resultados del motor Gmsh y GetDP

A-CAD c8a05e4. Flechas en mm para 32 elementos. El error se mide respecto de Timoshenko.

| h (mm) | Euler-Bernoulli | Timoshenko | FEM |
|---:|---:|---:|---:|
| 50 | 3,2000000 | 3,2062400 | 3,2054588 |
| 80 | 0,7812500 | 0,7851500 | 0,7849593 |
| 100 | 0,4000000 | 0,4031200 | 0,4030223 |
| 125 | 0,2048000 | 0,2072960 | 0,2072460 |
| 200 | 0,0500000 | 0,0515600 | 0,0515478 |
| 250 | 0,0256000 | 0,0268480 | 0,0268418 |

Con h = 100 mm, las mallas de 4, 8 y 32 elementos dan 0,396870, 0,401558 y 0,403022 mm. La primera podría llevar a aceptar por error una sección que excede el límite de 0,400 mm. El cambio de decisión es el punto central del laboratorio.

Con h = 101 mm, el modelo de 32 elementos da 0,391230 mm. Es la primera altura entera admisible para el criterio de flecha del ejercicio. Para diseñar una pieza real también hay que revisar tensiones, estabilidad, apoyos y las hipótesis de idealización.

Queda pendiente comprobar el recorrido táctil y el guardado de una variante en tableta.
