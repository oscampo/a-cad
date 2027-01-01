# Laboratorios interactivos de ingeniería con A-CAD

El dibujo reúne la pregunta, los datos, el cálculo y la comprobación. Quien empieza puede experimentar antes de aprender a formular. Quien audita el cálculo puede rastrear cada resultado hasta sus hipótesis. Véanse el [manifiesto](../MANIFIESTO.md) y el [manual de FEM](../docs/11-archivo-y-exportacion.md#exportar-a-onelab).

## Seguimiento

**Fase 1 · Prototipos.** El primer hito es completar tres experiencias y revisarlas antes de fijar una plantilla. Cada fila representa un problema, aunque genere varios materiales.

| ID | Tema | Estado | Próxima comprobación |
|---|---|---|---|
| P01 · 1.1 | [Barra a tracción](fem/01-traccion/README.md) | En revisión · v4 aprobada | [P01.acad](fem/01-traccion/P01.acad) · 9 escenarios verificados. Pendientes las leyendas y la prueba en tableta |
| P02 · 2.1 | [Viga en voladizo](fem/02-voladizo/README.md) | En revisión | [P02.acad](fem/02-voladizo/P02.acad) · Seis alturas y tres mallas verificadas. Probar en tableta y reabrir una variante |
| P03 · 3.2 | [Placa con agujero](fem/03-placa/README.md) | En revisión | [P03.acad](fem/03-placa/P03.acad) · Cuatro diámetros y tres mallas verificados. Editar la cota en tableta y reabrir una variante |
| 1.2 | Barras en serie | Pendiente | Comparar con suma de flexibilidades |
| 1.5 | Dilatación restringida | Pendiente | Contrastar expansión libre y reacción |
| 1.6 | Cercha triangular | Pendiente | Comprobar equilibrio de nudos |
| 1.7 | Grúa de pared | Pendiente | Adaptar [grúa](../ejemplos/grua-onelab.acad) |
| 2.2 | Viga simplemente apoyada | Pendiente | Verificar apoyos y flecha central |
| 5.1 | Pared térmica | Pendiente | Comprobar flujo constante |
| 6.1 | Placas paralelas | Pendiente | Comparar con campo uniforme sin efectos de borde |

Al cerrar cada sesión, actualizar estado, enlace y próxima acción. Registrar en la ficha del problema la versión de A-CAD, pruebas realizadas, valores obtenidos, límites y dispositivo. Enlazar incidencias reproducibles con pasos, resultado esperado y observado. Git conserva el historial.

**Estados** · Pendiente → En diseño → Prototipo → En revisión → Publicado. Para pasar a revisión se necesita una prueba reproducible. Para publicar se completa la lista de calidad y se registra dónde quedó disponible. Si hay un bloqueo, anotar su causa en la última columna.

## Ruta de aprendizaje

| Nivel | Actividad | Evidencia |
|---|---|---|
| 1 · Explorar | Predecir, variar un dato y observar | Explicar un cambio |
| 2 · Aplicar | Adaptar un modelo verificado | Resolver otra combinación de datos |
| 3 · Comprender | Comparar hipótesis, ecuaciones y resultados | Justificar las diferencias |
| 4 · Formular | Elegir incógnitas, pruebas y condiciones | Construir y verificar un modelo propio |

Un problema puede reunir los cuatro niveles. Por ejemplo, una misma viga permite comparar teoría analítica, rigidez matricial, elemento de viga, continuo 2D y mediciones disponibles al variar L/h.

## Productos y fases

- **EX** · Ejemplo interactivo de 3–10 min con controles y pregunta.
- **TU** · Tutorial guiado de 15–40 min con inicio, pasos, puntos de control, errores y solución.
- **LAB** · Laboratorio de 30–90 min con hipótesis, ensayos, registro y conclusiones.
- **MOD** · Plantilla adaptable con parámetros, supuestos y límites.
- **VER** · Caso reproducible con referencia independiente, tolerancia y error. Candidato a prueba de regresión.

1. Construir P01, P02 y P03. Revisar lectura, interacción y validez física.
2. Acordar plantilla, convenciones, capas, identificadores y distribución a partir de los pilotos.
3. Publicar los diez problemas del tablero. Preparar catálogo y prever traducción al inglés.
4. Conectar fundamentos matemáticos con cada experiencia.
5. Extraer modelos profesionales reutilizables con verificación y límites.
6. Explorar aplicaciones avanzadas y comunicar necesidades a desarrollo.

## Mapa curricular

Los números de cada fila siguen el orden propuesto dentro del módulo. Los temas pendientes requieren comprobar soporte antes de ofrecerlos.

| Módulo | Secuencia |
|---|---|
| 0 · Primer contacto | Abrir y resolver → anatomía del documento → geometría y regiones → escalas y mapas → criterio de confianza |
| 1 · Barras | Tracción → serie → paralelo → sección escalonada → dilatación → cercha triangular → grúa → hiperestaticidad → mecanismos |
| 2 · Vigas | Voladizo → apoyos simples → carga distribuida → momento → cortante y esbeltez → sección variable → continuidad → pórtico → fundación elástica |
| 3 · Elasticidad | Tracción uniforme → agujero → diámetro variable → esfuerzo y deformación planos → Lamé → dos materiales → viga 1D y 2D → filetes → principales y von Mises |
| 4 · Precisión | Malla → tamaño → convergencia → refinamiento local → desplazamientos y esfuerzos → cargas puntuales → esquinas → energía → criterio de parada |
| 5 · Calor | Pared → multicapas → generación → convección → aleta → puente térmico → flujo → balance |
| 6 · Electricidad | Placas → campo → capacitancia → dieléctricos → microcinta → lámina conductora → concentración de corriente → magnetostática |
| 7 · Matemáticas | Problema de frontera → incógnita → prueba → residuos → integración por partes → forma débil → condiciones → trabajo virtual → interpolación → rigidez → ensamblaje → FEModel |
| 8 · Exploración | Termoelasticidad, efecto Joule, torsión y analogía de Prandtl, armónicos, múltiples incógnitas, identificación, acoplamientos y GetDP |

## Producción y guía de estilo provisional

Crear una carpeta por problema en tutoriales/fem, con ficha README, dibujo, verificaciones y recursos que correspondan. Seguir el orden de evaluación de A-CAD. Probar el recorrido táctil antes de fijar la plantilla.

1. Definir objetivo, público, pregunta y predicción.
2. Declarar hipótesis, unidades, referencia y tolerancias.
3. Construir geometría, datos, ecuaciones y salidas vinculadas.
4. Probar el caso base y variaciones independientes.
5. Ordenar pregunta, dibujo, controles, resultados, actividades, teoría, formulación y límites. Identificar cada función con texto además del color. Probar azul para datos, verde para resultados, naranja para actividades, violeta para FEM, rojo para avisos y gris para auxiliares.
6. Repetir desde cero y registrar dificultades.
7. Publicar los materiales revisados y actualizar este tablero.

### Lista de calidad por problema

- [ ] Técnica · Abrir, editar, recalcular, guardar y reabrir. Comprobar geometría y dispositivos.
- [ ] Científica · Revisar dimensiones, hipótesis, referencia, error, sensibilidad a malla cuando proceda y límites.
- [ ] Didáctica · Probar instrucciones sin asistencia, preguntas, resultados intermedios y diagnóstico de errores.
- [ ] Visual · Comprobar legibilidad en tableta, etiquetas, escalas, unidades y superposiciones.
