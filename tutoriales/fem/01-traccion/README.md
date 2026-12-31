[← Plan y seguimiento](../../README.md)

# P01 · ¿Cuánto se alarga una barra?

**Prototipo · EX + LAB + VER** · 10 minutos para explorar y 20 para justificar. Se requiere conocer fuerza y área. Puedes empezar sin conocer la formulación débil.

## Antes de calcular

Descarga [P01.acad](P01.acad) y ábrelo en [A-CAD](https://oscampo.github.io/a-cad/) con **Archivo → Abrir**. El dibujo incluye el caso base resuelto. La primera vez que cambies el modelo, el motor experimental puede necesitar conexión.

Una barra horizontal de un metro se estira al tirar del extremo B. El extremo A permanece fijo. Si duplicas la carga, ¿la barra almacenará el doble de energía? Anota tu predicción antes de mirar la tabla.

1. Localiza la línea AB y la flecha naranja. La cota indica la longitud real. La escala del dibujo es 1:10. La flecha representa fuerza, no desplazamiento.
2. Lee la primera componente del desplazamiento de B. La segunda es transversal y debe valer cero. Compara el resultado con el alargamiento de Hooke.
3. Abre las propiedades de la flecha con doble toque y cambia la magnitud de 10 a 20 kN. Conserva su dirección. Cuando S valga 1, anota alargamiento, esfuerzo y energía.
4. Restablece 10 kN. Edita el texto azul de datos y sustituye solo el área de 100 por 200 mm². Repite la lectura.
5. Explica qué cambió en la rigidez en cada ensayo. Restablece 100 mm² para recuperar el caso base.

Si S vale 0, consulta `S.error=` y el [manual](../../../docs/11-archivo-y-exportacion.md#calcular-sin-salir-de-a-cad). Si aparecen avisos en la última fila, comprueba primero que el cálculo haya terminado y que la llamada a femsolve esté encima de los resultados.

## Contrasta tus medidas

| Ensayo | Carga (kN) | Área (mm²) | Rigidez (N/mm) | Alargamiento (mm) | Esfuerzo (MPa) | Energía (J) |
|---|---:|---:|---:|---:|---:|---:|
| Base | 10 | 100 | 20 000 | 0,5 | 100 | 2,5 |
| Doble carga | 20 | 100 | 20 000 | 1 | 200 | 10 |
| Doble área | 10 | 200 | 40 000 | 0,25 | 50 | 1,25 |

Con E = 200 GPa, la rigidez es k = EA/L. El esfuerzo es P/A y el alargamiento es P/k. En el primer ensayo la deformación unitaria es 0,0005. Al aplicar gradualmente la carga, la fuerza media es P/2. Por eso la energía U = P²/(2k) se cuadruplica cuando duplicas P. Al duplicar el área manteniendo P, la rigidez se duplica y la energía se reduce a la mitad.

## Del cálculo manual al modelo

**Rigidez matricial.** Escribe los desplazamientos axiales en el orden A, B. La matriz elemental es k multiplicado por `[1, -1; -1, 1]`. Sustituye el desplazamiento nulo de A antes de resolver. La segunda fila da k·uB = P y la primera da una reacción de −P. La matriz completa es singular si dejas la barra libre.

**Trabajo virtual.** Imagina un desplazamiento de prueba w compatible con los apoyos. El trabajo interno virtual debe igualar el de la carga para cada w admisible.

$$
\int_0^L EA\,\varepsilon(u)\,\varepsilon(w)\,dx = P\,w_x(B)
$$

En el dibujo, `UnknownFun` representa el desplazamiento, `TestFun` la prueba y `F*w(B)` el producto escalar de la fuerza y el desplazamiento virtual. El grupo Barras contiene una línea. Las condiciones fijan A e impiden el movimiento transversal de B. Esta última restricción elimina un movimiento libre en el modelo 2D.

**Por qué basta un elemento.** El esfuerzo es constante y el desplazamiento varía linealmente. Un elemento axial lineal representa esa solución exactamente, salvo redondeo. Subdividir sin controlar los movimientos transversales introduce mecanismos. Aquí se supone área uniforme, carga axial estática, elasticidad lineal y pequeñas deformaciones. Se excluyen flexión, pandeo y concentraciones locales en los extremos.

**Cómo leer W.** En el modelo W integra EA por el cuadrado de la deformación. Equivale a P·uB. La energía almacenada es W/2.

## Registro de verificación

A-CAD 3.1.0, base ca353ad, motor oficial motor-1. Se exportó cada variante con exportOnelab en modo de resolución, se malló con Gmsh y se resolvió con GetDP. La tabla da los valores analíticos y los tres ensayos coincidieron dentro de 0,000001 en las unidades indicadas. El desplazamiento transversal fue cero. La comparación matricial se desarrolla arriba a mano.

Pendientes para publicación · repetir el recorrido táctil en tableta, guardar y reabrir una variante desde la interfaz y probar las instrucciones con un lector nuevo.
