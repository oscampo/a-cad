# P03 · Placa con agujero central

[Modelo de A-CAD](P03.acad) · [PDF de tres páginas](P03.pdf)

## Recorrido de prueba

1. En A-CAD, abre el dibujo con **Archivo → Abrir**. El caso de 20 mm trae las tres soluciones guardadas. La primera modificación puede requerir conexión para descargar el motor.
2. Localiza A en la esquina inferior izquierda y T en el borde superior del agujero. El eje x apunta a la derecha. La cota de diámetro controla la geometría. La variable q controla la tracción, expresada en MPa. Las flechas indican su dirección.
3. En la página 2 lee el esfuerzo horizontal en T para cada malla. Compara el mapa de la malla fina con la forma del agujero. ¿En qué puntos del contorno encontrarías compresión aun cuando tiras de la placa?
4. En la página 3 predice el mayor diámetro admisible de la lista antes de ver la solución. Vuelve a la página 1 y edita con doble toque la cota de diámetro. Mantén las unidades y prueba 10, 20, 30 y 40 mm. Espera a que las tres soluciones valgan 1. El círculo de la gráfica sigue el caso activo. Las cuatro filas son estimaciones de Heywood para comparar con él.
5. Para aislar el efecto de la carga, restablece el diámetro de 20 mm y reduce q de 100 a 50 MPa. En elasticidad lineal, el esfuerzo en T debe reducirse a la mitad y el factor de concentración debe mantenerse. Recupera los 100 MPa.

## Solución comentada

Placa de 200 × 100 × 5 mm, escala de dibujo 1/2. Material elástico lineal con E = 70 GPa y ν = 0,33. Se supone esfuerzo plano, tracción uniforme, agujero centrado y sin cargas en su borde. El borde izquierdo tiene desplazamiento horizontal nulo. Solo A queda restringido verticalmente. El ancho H se mide en dirección perpendicular a la fuerza.

Con q = 100 MPa, la fuerza resultante es F = qHt = 50 kN. Al pasar por el agujero, el área resistente se reduce a (H − d)t. Por eso el esfuerzo medio neto es q/(1 − d/H). Para d = 20 mm vale 125 MPa.

El factor bruto divide el esfuerzo horizontal en T por q. El factor neto divide ese mismo esfuerzo por el promedio neto. El segundo equivale al primero multiplicado por (1 − d/H). La referencia de Heywood usada en el [ejemplo del repositorio](https://github.com/oscampo/a-cad/blob/c8a05e4/ejemplos/placa-onelab.acad) estima el factor neto mediante 2 + (1 − d/H)³. Es una correlación aproximada para comparar con el modelo de la placa finita.

### Sensibilidad de la solución en T

| Tamaño objetivo en placa / en T (mm) | Nodos de la malla | Triángulos | Esfuerzo horizontal en T (MPa) |
|---|---:|---:|---:|
| 6 / 1 | 1 560 | 2 958 | 317,291 |
| 4 / 0,5 | 2 780 | 5 348 | 317,968 |
| 3 / 0,25 | 4 473 | 8 678 | 317,349 |

Los valores oscilan al refinar. El cambio de 0,195 % entre las dos últimas mallas mide sensibilidad, sin garantizar una cota del error. La malla fina da factores 3,173 bruto y 2,539 neto. El esfuerzo supera la aproximación de 314 MPa en un 1,067 %. Se compara la componente horizontal en T, no el máximo global de von Mises.

### Reto de diseño

| Diámetro (mm) | Heywood (MPa) | FEM fino (MPa) | Margen hasta 345 MPa |
|---:|---:|---:|---:|
| 10 | 303,222 | 305,996 | +39,004 MPa |
| 20 | 314,000 | 317,349 | +27,651 MPa |
| 30 | 334,714 | 339,681 | +5,319 MPa |
| 40 | 369,333 | 377,350 | −32,350 MPa |

**30 mm** es el mayor de los cuatro diámetros ensayados que satisface el criterio. La tracción máxima teórica para este caso es 345 / 3,39681 ≈ 101,57 MPa. El ejercicio compara opciones discretas. El límite es didáctico y no representa una propiedad certificada del aluminio.

### Verificación

A-CAD c8a05e4 con Gmsh y GetDP del motor motor-1. Se calcularon tres mallas para 20 mm y la malla fina para los otros tres diámetros, ajustando el radio y la posición de T en copias del modelo. PlaneGCS confirmó que T se desplaza con el radio al editar la cota en los cuatro casos. A 50 MPa y con d = 20 mm, el motor dio 158,6745 MPa en T, la mitad del valor inicial. La prueba en tableta con edición de cotas, guardado y reapertura queda pendiente.
