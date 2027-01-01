# ¿Conviene sustituir Open CASCADE por Geonel en A-CAD?

**Decisión propuesta. Mantener Open CASCADE en producción. Evaluar Geonel en paralelo para operaciones concretas.** Geonel reduce el tamaño y resultó rápido en piezas pequeñas. El obstáculo principal es conservar la identidad de los objetos cuando cambia la topología. El segundo es respetar la interpretación que hace A-CAD de los perfiles.

## Probar el adaptador en el editor

La rama incluye una compilación experimental de A-CAD con Geonel 0.2.0 en el worker 3D. Usa una copia de tus dibujos y un puerto propio para aislar la caché y los documentos locales. Con Node 22.12 o posterior, desde la raíz del proyecto, ejecuta

```sh
npm ci
npm run test:geonel
npm run build:geonel
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/geonel
```

Abre http://127.0.0.1:8000/ y comprueba que la versión incluye «Geonel». Abre [cilindro.acad](cilindro.acad). Con radio de 20 mm y altura de 80 mm, `Cilindro.vol` equivale a 100 530,965 mm³. Cambia la extrusión a 100 mm y comprueba que sube a 125 663,706 mm³.

### Booleanas de extrusión

Abre [booleanas.acad](booleanas.acad). Una placa de 40 × 20 × 10 mm recibe un resalte de radio 7 mm y un agujero pasante de radio 3 mm. Cambia `Alt` de 5 a 8. El volumen debe pasar de 8345,575 a 8722,566 mm³ y el área de la pared interior de 282,743 a 339,292 mm².

Abre [solape.acad](solape.acad). Dos placas de 20 × 20 × 10 mm se solapan 5 mm. Al unirlas, `Caja.Ext1.top.area` y `Caja.Ext2.top.area` miden la misma tapa de 700 mm². La pieza tiene seis caras, doce aristas y 7000 mm³.

### Redondeos y chaflanes

Abre [redondeos.acad](redondeos.acad). La caja de 40 × 20 × 10 mm tiene un redondeo de radio `R` y un chaflán de 1 mm en la arista opuesta. Cambia `R` de 2 a 4 mm. El área de `Caja.Red1.C1` pasa de 125,664 a 251,327 mm² y la de `Caja.Cha1.C1` sigue en 56,569 mm². Los volúmenes son 7945,664 y 7842,655 mm³.

Geonel usa `filletEdge` y `chamferEdge`. El adaptador reconoce las caras por las superficies anteriores y por sus vecinas. Si la procedencia resulta ambigua se detiene el paso. Los croquis conservan las aristas de referencia originales.

Al aplicar una sola operación a una arista de 40 mm, Geonel admite radio 10 y chaflanes de 10 y 12 mm aunque desaparezca el lateral. Open CASCADE rechaza esas tres recetas. Para intercambiar archivos evita esos límites. En el perfil con dos esquinas tangentes de la prueba de lazos, Geonel conserva dos parches en la punta tras restar y rechaza la unión que conecta material solo por una arista.

### Regiones y caras

Abre [regiones.acad](regiones.acad). Una superficie cilíndrica de radio 4 mm divide la caja en dos regiones. Con `Alt` en 10 mm, `Caja.Div1.R1.vol` y `Caja.Div1.R2.vol` dan 502,655 y 7497,345 mm³. Cambia `Alt` a 15 mm. Los volúmenes suman 12 000 mm³ y el área exterior pasa de 2800 a 3400 mm². La pared compartida queda fuera del área exterior.

A-CAD agrupa caras planas y cilíndricas compatibles en la selección, las medidas y la visualización. Las superficies originales pueden seguir separadas en la geometría STEP. Los perfiles del croquis pueden extenderse fuera del material restante. Las regiones todavía no constituyen una malla FEM 3D.

En la prueba de dos divisiones cruzadas, Open CASCADE mantiene una costura de 10 mm en media pared cilíndrica. Geonel devuelve esa mitad como una sola cara. Las pruebas comparan áreas y volúmenes y comprueban esa diferencia de topología.

### Selección y croquis en una cara

Abre [caja.acad](caja.acad) y selecciona la ventana. Toca la esquina superior derecha para consultar el vértice (40, 20, 10) mm. Dos toques en el punto medio del borde superior muestran 40 mm. Dos toques en el centro muestran la cara `top` de 800 mm². Pulsa **Dibujar aquí**. Al variar la altura de la caja, el plano de ese croquis sigue a la cara.

En la hoja también puedes escribir `$Pieza.Tejido.area=$` y `$Pieza.Filo.L=$` para leer los 400 mm² de la cara lateral y los 10 mm de la arista generada por el punto Filo. Gira la vista para verlas. Los vértices se consultan a partir de los extremos de las aristas dibujadas con precisión de pantalla y carecen de identificadores persistentes.

El comando `npm run test:geonel` compara medidas, referencias y cantidades de partes con OCCT en las mismas recetas. Incluye una ranura, el recorte de una arista, los dos extremos de un semicírculo, los seis lados de una caja y dos croquis encadenados. [El inventario](../../src/geonelaristas.js) coteja los bordes de cada cara extraída con los del cuerpo usando extremos, punto medio y longitud. Esta operación añade coste y puede fallar con bordes coincidentes o parametrizaciones distintas. Las longitudes proceden del núcleo.

La selección del motor se hace al compilar. La compilación habitual y la de FEM conservan OCCT. La experimental funciona en un hilo y sin el motor de FEM. Usa las ventanas y recetas existentes y separa las firmas de resultados para recalcular al cambiar de motor. Un fallo de Geonel se informa en el paso correspondiente, sin cambiar de motor.

El [adaptador](../../src/geonel.js) valida los perfiles, construye extrusiones y revoluciones y devuelve medidas y mallas agrupadas por cara. Para operaciones entre sólidos usa STEP en memoria con `merge: 'none'` para conservar regiones coplanares. Los tiempos de la evaluación original que sigue excluyen este trabajo adicional. La [prueba del adaptador](../../test/geonel.test.mjs) incluye dos tapas solapadas, piezas separadas por un corte, reposición de material, la cámara de Ussing y 100 cambios de radio.

**Límites.** La procedencia se infiere a partir de un punto de cada cara, su perfil y las fronteras intermedias. Puede equivocarse en coincidencias complejas. Antes de usar una referencia en cálculos de diseño, contrástala con OCCT. Quedan fuera las booleanas con superficies y los giros con huecos. Faltan pruebas en Safari de iPad y sin conexión.

## Alcance y versiones

- [A-CAD e45d6da](https://github.com/oscampo/a-cad/tree/e45d6da) utiliza [replicad-opencascadejs 1.2.1](https://www.npmjs.com/package/replicad-opencascadejs/v/1.2.1), compilación de OCCT 8.0.1 según [la receta de A-CAD](../nucleo/fuentes.json). Probé la variante de un hilo y [el adaptador real](../../src/solido.js).
- [Geonel 0.2.0 en npm](https://www.npmjs.com/package/geonel/v/0.2.0), motor rápido WASM con un hilo y un adaptador parcial escrito para esta prueba. Revisé además [el repositorio en 3cd8789](https://github.com/4kk11/geonel/tree/3cd878941c727f41e4dc634fdb95650012b3a9ea). Las mediciones son del paquete publicado. El repositorio también contiene otros motores y una aplicación CAD propia.
- **Alcance de la decisión.** La interfaz de A-CAD permite croquis y extrusiones. El núcleo también implementa giros y booleanas. Sustituirlo exige cubrir ambos niveles. El cambio no sustituye el solucionador de restricciones 2D ni Gmsh ni GetDP.

## Comparación de capacidades

| Criterio | Open CASCADE en A-CAD | Geonel 0.2.0 | Implicación |
|---|---|---|---|
| Modelo | B-rep con curvas y superficies analíticas y NURBS | B-rep con superficies analíticas y NURBS | Ambos permiten trabajar sobre geometría y generar triángulos para dibujar. |
| API | Binding de bajo nivel con subconjunto de OCCT y adaptador propio | API de comandos CAD de alto nivel, objetos Shape y API de archivos | Geonel simplifica prototipos. No todos los comandos de su aplicación están en npm. |
| Perfiles | Segmentos, arcos, círculos, huecos, planos y orientación de A-CAD | Curvas, regiones y extrusión con o sin tapas | Probé círculos y perfiles rectilíneos en XY. Faltan arcos mixtos, contornos anidados, planos arbitrarios y sentido de normales. |
| Booleana y revolución | Unión, resta, intersección y giro con gestión de procedencia | Las cuatro operaciones funcionaron en la muestra | Un corte puede devolver varios sólidos. Hay que conservarlos y aplicar las operaciones posteriores a todos. |
| Caras persistentes | Generated, Modified e IsDeleted alimentan la correspondencia entre caras y pasos | faces() y mesh().faces identifican las caras actuales. No encontré en [la API pública](https://unpkg.com/geonel@0.2.0/dist/cad.d.ts) una historia equivalente por cara | Bloqueante para reemplazo general. La historia de OCCT también requiere lógica propia y pruebas. |
| Propiedades | Área, volumen, áreas de caras y número de fragmentos | Área, volumen, normales y propiedades de caras | Una suma global correcta puede ocultar una selección incorrecta. |
| Visualización | Malla con tolerancias, normales e índices agrupados por procedencia | Malla con posiciones, normales, índices, cara por triángulo y líneas | Adaptar selección, colores y orientación. mesh() no expone las mismas tolerancias que la extracción actual. |
| Nuevas funciones | El paquete incluye interfaces para redondeos y STEP. Exponerlas requiere integración | Comandos de filete, chaflán, vaciado, barrido, loft, superficies y más | Geonel merece una prueba si estos comandos son prioritarios. No medí su robustez aquí. |
| Intercambio | OCCT tiene herramientas STEP. La hoja no ofrece automáticamente todo lo disponible en el binding | STEP de entrada y salida, STL y OBJ. Prueba de ida y vuelta propia abajo | Probar archivos externos, unidades, tolerancias y ensamblajes. STEP por sí solo no conserva la receta de A-CAD. |
| Precisión | Tolerancias geométricas, validaciones de forma y de intención en el adaptador | Motor rápido de punto flotante con tolerancias. El paquete JS no incorpora el motor exacto | Ninguno garantiza éxito universal. Comparar también validez, contornos, distancias y topología. |
| Fallos | El worker separa errores de pieza y caídas del núcleo | Un comando puede devolver ok falso, notas o excepciones | Tratar respuestas vacías, parciales o con advertencias. Cancelar trabajos largos terminando el worker. |
| Madurez | Ecosistema OCCT consolidado. A-CAD ya mantiene receta, pruebas y despliegue | Paquete JS reciente. npm registra 0.1.0 y 0.2.0 en días consecutivos | Fijar versión e integridad, conservar binarios reproducibles y validar cada actualización. |
| Mantenimiento | Binding parcial y varias capas de dependencias | C++17 de cabeceras, JS tipado y WASM publicado | Si necesitamos exponer historia desde C++, aumenta el coste de mantener una compilación propia. |

## Dos pruebas que cambian la decisión

### Una unión correcta puede perder información

La prueba de [caras con nombre](../../test/solido.test.mjs) une dos prismas de 20 × 20 × 10 mm desplazados 15 mm. Las tapas A y B comparten 5 × 20 mm. Ambas deben poder consultarse por separado después de la unión. Cada tapa conserva 400 mm², con 100 mm² comunes. La cara interior tapada desaparece.

| Ruta | Volumen (mm³) | Caras superiores disponibles (mm²) |
|---|---:|---|
| Adaptador de A-CAD con OCCT | 7.000 | A = 400, B = 400 mediante procedencia |
| Geonel cad.booleanUnion | 7.000 | 700 |
| Geonel vía STEP con merge planes o all | 7.000 | 700 |
| Geonel vía STEP con merge none | 7.000 | 300, 100, 300 |

[Prueba independiente](caras.mjs) y [datos obtenidos](caras.json). Con tres fragmentos se podría reconstruir esta pieza mediante intersecciones y pertenencia múltiple. Asignar por la cara más cercana o por número es frágil cuando se modifican cotas, desaparecen caras o aparecen simetrías. Para una futura condición FEM aplicada a una cara, seleccionar la superficie incorrecta alteraría la carga o el apoyo. La selección debe marcarse como ambigua si no se puede garantizar.

### Un hueco que queda fuera

Un círculo de radio 5 mm tiene un supuesto hueco de radio 1 mm a 9 mm del centro. Se extruye 5 mm. A-CAD rechaza la receta. Geonel recibe dos curvas independientes, produce dos cuerpos válidos y entrega unos 408,407 mm³ en total. Es coherente con su API. La intención de restar el segundo contorno la conoce A-CAD. Se necesita una validación explícita de inclusión, intersecciones y contactos. Ambos rechazaron una altura nula.

## Mediciones reproducibles

Chromium 156.0.8078.79 en Linux, automatizado con Playwright. Cada núcleo se cargó por HTTP local en un worker de módulo con un hilo. Tres contextos nuevos por motor, en orden G-O-O-G-G-O. Las cifras excluyen Internet, interfaz y dibujo final. El inicio incluye importar el módulo e inicializar WASM dentro del worker. El navegador puede reutilizar compilaciones. Las corridas se realizaron en una máquina compartida.

| Indicador | OCCT | Geonel |
|---|---:|---:|
| WASM de un hilo, bytes | 22.942.327 | 10.001.265 |
| Mismo archivo gzip nivel 9, bytes | 7.190.681 | 3.442.421 |
| Inicio mediano, ms | 791,0 | 572,5 |
| Intervalo observado al iniciar, ms | 762,0–965,6 | 512,2–752,7 |
| Casos válidos con área, volumen cuando aplica y triangulación correctos según el criterio de prueba | 16/16 | 16/16 |
| Entradas inválidas según A-CAD rechazadas | 2/2 | 1/2 |

El ahorro comprimido es de **52,1 %** sobre el WASM individual. No se midieron RAM máxima, batería, tráfico real de Pages ni tamaño total de la PWA. La variante multihilo es otro archivo. Si se precargan ambas se pierde buena parte de la ventaja.

### Tiempo por reconstrucción

Mediana de tres medianas de 11 reconstrucciones por caso tras una inicial. Se incluyen construcción, medidas, teselación y liberación. Los errores corresponden a la primera llamada. Milímetros, mm² y mm³. Los tiempos son orientativos. OCCT ejecuta el adaptador completo de A-CAD con seguimiento de caras. Geonel ejecuta un prototipo que todavía omite ese trabajo y otras validaciones. Las tolerancias de malla no están igualadas. Por eso estos datos comparan rutas de ejecución y no permiten afirmar un factor de aceleración para una futura migración.

| Caso | OCCT (ms) | Geonel (ms) | Triángulos OCCT / Geonel |
|---|---:|---:|---:|
| dosHuecos | 31.80 | 5.10 | 524 / 404 |
| giro90 | 10.00 | 1.00 | 132 / 370 |
| huecoFuera | Error: Los huecos deben quedar dentro del relleno, sin tocarse. | aceptado | — |
| alturaNula | Error: La altura de la extrusión no puede ser cero. | Error: extrudeCrv input a height is missing | — |
| prisma | 6.80 | 1.10 | 12 / 12 |
| cilindro | 5.10 | 2.60 | 248 / 252 |
| pared | 5.90 | 0.70 | 126 / 128 |
| negativa | 10.50 | 0.90 | 12 / 12 |
| anillo | 16.60 | 4.40 | 504 / 768 |
| taladro | 43.20 | 8.40 | 268 / 272 |
| microtaladro | 47.20 | 3.70 | 268 / 144 |
| borde | 30.20 | 4.00 | 268 / 272 |
| union | 44.60 | 3.20 | 28 / 12 |
| interseccion | 25.60 | 3.00 | 12 / 12 |
| diferencia | 25.00 | 4.50 | 12 / 12 |
| giro | 12.30 | 2.50 | 504 / 768 |
| abierto | 1.10 | 0.30 | 2 / 2 |
| particion | 34.60 | 4.40 | 24 / 24 |

En los casos válidos se exigió error absoluto en área y volumen de hasta 10⁻⁸ × max(1, |referencia|), ausencia de volumen en superficies y al menos un triángulo. Las referencias analíticas están en [prueba.mjs](prueba.mjs). Se probó un taladro de radio 0,05 mm y otro con una pared restante de 0,001 mm. En la partición se conservan dos cuerpos. La suma de áreas y volúmenes no prueba por sí sola posición, orientación, estanqueidad, fidelidad de la malla ni estabilidad de referencias.

Geonel escribió y volvió a abrir los 16 resultados mediante STEP en cada ronda. Se comprobó el volumen agregado o el tipo de superficie. Fue una prueba interna, fuera de los tiempos. No prueba interoperabilidad con OCCT u otro lector. No medí la ruta STEP de OCCT.

### Cómo repetir

Desde una copia aislada de esta rama, con Node 22 o superior (usé 24.22.3), Python 3, Playwright y Chromium disponibles. No hacer la instalación exploratoria en el entorno de publicación.

```sh
npm ci --ignore-scripts
npm install --no-save --ignore-scripts geonel@0.2.0
node test/solido.test.mjs
node test/solidoref.test.mjs
cd tools/evaluacion-geonel
node caras.mjs
node prueba.mjs geonel
node prueba.mjs occt
python3 navegador.py > resultados.json
python3 resumen.py
```

[Resultados completos](resultados.json) · [Prueba de navegador](navegador.py) · [Verificación y resumen](resumen.py). La prueba presupone la estructura de archivos de estas versiones. Para producción haría falta integrar el empaquetador y comprobar la instalación sin conexión. Las suites originales de A-CAD pasaron con OCCT. El adaptador Geonel cubre solo el subconjunto descrito.

## Riesgos y costes de adopción

**Web e iPad.** Ambos funcionan en workers. La [interfaz JS de Geonel](https://github.com/4kk11/geonel/blob/3cd878941c727f41e4dc634fdb95650012b3a9ea/bindings/js/README.md) requiere aislamiento de origen para varios hilos mediante SharedArrayBuffer. Para GitHub Pages partiría de un hilo. Preservaría carga diferida, caché por versión, liberación explícita y terminación del worker. [A-CAD](../../src/nucleo3d.js) observa el tamaño del heap WASM y puede cerrar el worker al quedar ocioso. El adaptador usa la propiedad `memory` de Geonel para informar del tamaño de la memoria WASM al mismo controlador. Medir en Safari/iPad con documentos reales, fuera de línea y con FEM activo es una condición de adopción.

**Licencias.** A-CAD es MIT. El paquete actual se declara LGPL-2.1-only. El proyecto ya dispone de un [procedimiento de fuentes y distribución](../nucleo/README.md). Geonel declara [Apache-2.0](https://github.com/4kk11/geonel/blob/3cd878941c727f41e4dc634fdb95650012b3a9ea/LICENSE), con concesión de patentes bajo sus términos. Facilita distribuir binarios sin una obligación equivalente de ofrecer el código fuente bajo esa licencia. Habría que conservar licencia, atribuciones y avisos aplicables, identificar modificaciones y revisar [THIRD_PARTY_NOTICES](https://unpkg.com/geonel@0.2.0/THIRD_PARTY_NOTICES). Mantener las fuentes correspondientes a versiones ya distribuidas. El cambio no altera las obligaciones de Gmsh y GetDP. Es una lectura técnica, pendiente de revisión legal antes de publicar.

**Fiabilidad.** El [README de Geonel](https://github.com/4kk11/geonel/blob/3cd878941c727f41e4dc634fdb95650012b3a9ea/README.md#current-limits) reconoce que quedan sin resolver correctamente cerca del 30 % de los filetes constantes y el 70 % de los variables de sus ensayos. El proyecto publica resultados competitivos en booleanas y filetes frente a otros núcleos. Sus corpus, versiones y criterios son distintos de esta medición. No implican esas tasas de fallo en las extrusiones de A-CAD. Safari figura parcialmente probado e iPad pendiente en esa aplicación. No probé dispositivos físicos.

**Documentos y FEM.** Conservar los pasos paramétricos del archivo, las unidades y los nombres. Versionar el motor y el adaptador en la firma de resultados antes de alternar motores. Invalidar valores calculados incompatibles y mostrar divergencias antes de guardar. Una pieza antigua debe seguir abriendo con su motor original. Para una futura aplicación de cargas sobre caras hacen falta referencias estables, normales y grupos físicos comprobables. El [Gmsh actual de A-CAD](../motor/compilar.sh) se compila sin Open CASCADE. Ninguna de estas dos rutas entrega hoy automáticamente un sólido mallable para FEM 3D. Verificar la frontera sólida, transferir etiquetas y generar elementos volumétricos sería otro proyecto. Los triángulos de pantalla no bastan.

## Opciones y siguiente decisión

| Alternativa | Coste relativo | Cuándo elegirla |
|---|---|---|
| Mantener OCCT | Bajo | Recomendado hoy. Continuidad de archivos, referencias y pruebas. |
| Probar Geonel en paralelo, bajo opción de desarrollo | Medio | Si pesan la descarga, la latencia o el acceso a nuevos comandos. Ejecutar la misma receta y contrastar resultados sin escribir el alternativo en el documento. |
| Ofrecer ambos motores permanentemente | Alto | Solo si una función exclusiva compensa dos rutas de caché, licencias, pruebas y soporte. Evitar elegir motor silenciosamente al fallar el otro. |
| Sustituir OCCT | Alto e incierto | Solo al demostrar equivalencia de referencias y archivos, además del beneficio de rendimiento en dispositivos reales. |

**Umbrales propuestos para autorizar una migración**

1. Ejecutar sin cambios los casos de [solido](../../test/solido.test.mjs) y [solidoref](../../test/solidoref.test.mjs) con ambos adaptadores, incluidas entradas inválidas y cambios paramétricos. Cero reasignaciones silenciosas y cero cuerpos omitidos.
2. Probar las tapas solapadas, caras que desaparecen, caras partidas y simétricas. Si la API no basta, estudiar un binding de procedencia en C++ antes de invertir en el resto de la migración.
3. Reabrir una colección de archivos reales, regenerar y comparar fórmulas, posiciones, superficies y nombres. Ensayar 100 cambios sucesivos en el iPad objetivo y comprobar memoria, interrupción, reapertura y PWA desconectada.
4. Medir de nuevo con validación y calidad gráfica equivalentes. Como criterio de negocio propuesto, exigir al menos 25 % de mejora en el percentil 95 de reconstrucción o 30 % de ahorro de transferencia real sin empeorar la estabilidad. Son metas para decidir, no resultados de esta prueba.

Si el segundo punto fracasa, mantendría OCCT y limitaría Geonel a investigación o conversión de archivos sin referencias persistentes.
