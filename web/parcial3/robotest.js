"use strict";

// Banco del Parcial 3 (L6 Mapping, L7 SLAM, L8 Motion planning y prácticas 6.3 y 7.3). Formatos:
//   single / multi : options + answer (índice o lista de índices)
//   pick           : code con un hueco {{0}} + options + answer: elegir qué opción rellena el hueco
//   numeric        : answer (número) + tol (absoluta) o tolRel (relativa) + unit
//   cloze          : code con huecos {{0}}, {{1}}… + blanks (lista de respuestas válidas por hueco)
//   bug            : code (líneas) + answer (nº de línea, empezando en 1) + fix (línea corregida)
// La teoría es conceptual: en el Parcial 2 real no cayó ningún cálculo de teoría.
// Campo wuolah = documento(s) de exámenes anteriores donde aparece (Teoria/Parcial-3/Examen/examenes_anteriores/).
const questions = [
  // ───────────── L6 · Construcción de mapas ─────────────
  { id: "L6-c01", lesson: "L6", topic: "Problemas de estimación", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué distribución estima el problema de mapping?",
    options: ["p(m | z₁:ₜ, x₁:ₜ)", "p(xₜ | z₁:ₜ, u₁:ₜ, m)", "p(x₁:ₜ, m | z₁:ₜ, u₁:ₜ)", "p(z | x, m)"],
    answer: 0,
    explanation: "En mapping las poses x₁:ₜ se conocen y se estima el mapa. No aparecen los movimientos u porque, con las poses conocidas, no hace falta modelo de movimiento. p(xₜ | …, m) es la localización (L5), p(x₁:ₜ, m | …) es el SLAM (L7) y p(z | x, m) es el modelo de observación." },
  { id: "L6-c02", lesson: "L6", topic: "Tipos de mapas", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un mapa representa las habitaciones como nodos y une con una arista las que están conectadas por una puerta, sin guardar distancias ni formas. ¿Qué tipo de mapa es?",
    options: ["De landmarks", "Topológico", "De rejilla de ocupación", "Semántico"],
    answer: 1,
    explanation: "Un mapa topológico es un grafo: los nodos son lugares (habitaciones, regiones) y las aristas, su conectividad. Ignora el detalle métrico. El semántico asigna significado a las regiones (cocina, oficina); el de landmarks guarda puntos característicos con posición y la rejilla guarda P(ocupada) por celda." },
  { id: "L6-c03", lesson: "L6", topic: "Mapas 3D", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué representación 3D es una discretización volumétrica del espacio, la versión 3D de una rejilla de ocupación?",
    options: ["Planos o primitivas geométricas", "Surfels", "Mallas (meshes)", "Vóxeles"],
    answer: 3,
    explanation: "Los vóxeles dividen el volumen en cubos, igual que la rejilla divide el plano en celdas. Los planos son una representación compacta con primitivas; los surfels son parches orientados sin conectividad explícita; las mallas son superficies conectadas." },
  { id: "L6-c04", lesson: "L6", topic: "Posición del landmark", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un robot en xᵥ = [x, y, θ] observa un landmark a distancia r y marcación α (medida desde el frente del robot). ¿Dónde está el landmark en el marco global?",
    options: ["[x + r·cos(θ + α), y + r·sin(θ + α)]", "[x + r·cos α, y + r·sin α]", "[x + r·sin(θ + α), y + r·cos(θ + α)]", "[r·cos(θ − α), r·sin(θ − α)]"],
    answer: 0,
    explanation: "Es m = xᵥ ⊕ z: la dirección global del landmark es la orientación del robot más la marcación, θ + α, y se proyecta la distancia con coseno en x y seno en y desde la posición del robot. Sin sumar θ se obtendría el punto como si el robot mirase a +x." },
  { id: "L6-c05", lesson: "L6", topic: "Incertidumbre del landmark", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un sensor range-bearing tiene σ_r y σ_α fijos. ¿Por qué la elipse de incertidumbre de un landmark lejano se estira en perpendicular al rayo?",
    options: ["Porque σ_r crece con la distancia", "Porque la covarianza en el marco global siempre es diagonal", "Porque la pose del robot tiene más incertidumbre en θ que en x", "Porque el error angular se multiplica por la distancia r: el mismo error de ángulo desplaza más el punto cuanto más lejos está"],
    answer: 3,
    explanation: "En el jacobiano de polares a cartesianas aparece r multiplicando a las derivadas respecto a α (−r·sin α, r·cos α). Un error de 3° a 3 m desplaza el punto unos 16 cm de lado; a 30 m, unos 1,6 m. La covarianza global no es diagonal aunque Q lo sea." },
  { id: "L6-c06", lesson: "L6", topic: "Fusión de medidas", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Dos medidas independientes del mismo landmark en 1D: z′₁ con σ₁ = 0,1 m y z′₂ con σ₂ = 0,5 m. ¿Cómo es la estimación por mínimos cuadrados?",
    options: ["La media simple (z′₁ + z′₂)/2, con la varianza media de las dos", "Más cerca de z′₁, y con una varianza menor que la de cualquiera de las dos medidas", "Igual a z′₂, porque la medida con más varianza cubre más posibilidades", "Más cerca de z′₁, pero con una varianza entre σ₁² y σ₂²"],
    answer: 1,
    explanation: "m̂ = (σ₂²·z′₁ + σ₁²·z′₂)/(σ₁² + σ₂²) es una media ponderada: pesa más la medida más precisa (z′₁). La varianza σ² = σ₁²σ₂²/(σ₁² + σ₂²) es menor que las dos: combinar medidas independientes siempre reduce la incertidumbre. Es el máximo del producto de las dos verosimilitudes." },
  { id: "L6-c07", lesson: "L6", topic: "EKF de mapping", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Por qué el EKF de mapping de landmarks no necesita paso de predicción?",
    options: ["Porque el mapa es estático: mₜ = mₜ₋₁ (A = I, B = 0, sin ruido), así que predecir deja la media y la covarianza igual", "Porque el sensor no tiene ruido", "Porque la predicción se hace con mínimos cuadrados antes de empezar", "Porque las poses del robot son desconocidas"],
    answer: 0,
    explanation: "El modelo de transición del mapa es la identidad sin ruido: μ̄ = μ y P̄ = P. Lo único que cambia la estimación es la corrección con cada observación. En localización o SLAM, la predicción mueve la pose y aumenta la covarianza." },
  { id: "L6-c08", lesson: "L6", topic: "EKF de mapping", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En el EKF de mapping se observa un landmark por primera vez y se añade al estado. ¿Cómo quedan los bloques de la covarianza que lo relacionan con los landmarks anteriores?",
    options: ["Iguales a Q_new, la covarianza del landmark nuevo", "Iguales a la covarianza de la pose del robot", "Se rellenan con la correlación de la última corrección", "A cero: no hay correlación cruzada, porque la pose del robot se conoce sin error"],
    answer: 3,
    explanation: "P se amplía como [[P, 0], [0, Q_new]], con Q_new = J·Σ_{rα}·Jᵀ. Si la pose tuviera error, todos los landmarks vistos desde ella lo compartirían y quedarían correlacionados (eso pasa en SLAM). En mapping cada landmark lleva su propio EKF y la covarianza es diagonal por bloques de 2×2." },
  { id: "L6-c09", lesson: "L6", topic: "Modelo inverso", kind: "Teoría", format: "multi", source: "Nueva",
    prompt: "Un haz de láser mide una distancia r. Según el modelo inverso del sensor, ¿qué afirmaciones son correctas? (Marca todas)",
    options: ["Las celdas que atraviesa antes del impacto son evidencia de espacio libre (P < 0,5)", "Las celdas cerca del extremo medido son evidencia de ocupación (P > 0,5)", "Las celdas más allá del extremo se marcan como libres", "Un solo haz aporta evidencia sobre muchas celdas", "Solo se actualiza la celda del extremo"],
    answer: [0, 1, 3],
    explanation: "El modelo inverso da P(mᵢ | zₜ, xₜ) para cada celda del haz: libre antes del impacto (por ejemplo 0,3), ocupada en el extremo (0,9) y sin información más allá (0,5), porque el haz no llegó. Así convierte una observación en evidencia para muchas celdas." },
  { id: "L6-c10", lesson: "L6", topic: "Log odds", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En la derivación de la rejilla de ocupación, ¿qué se consigue al dividir la ecuación de «celda ocupada» entre la de «celda libre» y tomar logaritmos?",
    options: ["Eliminar el modelo inverso del sensor", "Que las celdas dejen de ser independientes", "Que se cancelen los factores de escala que no se saben calcular y que la actualización pase a ser una suma", "Convertir la probabilidad en una distancia"],
    answer: 2,
    explanation: "Los factores p(zₜ | xₜ) y p(zₜ | z₁:ₜ₋₁, x₁:ₜ) aparecen igual en las dos ecuaciones y se cancelan al dividir. El logaritmo convierte los productos en sumas: lₜ = τₜ + lₜ₋₁ + l₀." },
  { id: "L6-c11", lesson: "L6", topic: "Log odds", kind: "Teoría", format: "multi", source: "Nueva",
    prompt: "¿Qué ventajas tiene guardar cada celda en log odds en vez de en probabilidad? (Marca todas)",
    options: ["Actualizar es sumar la evidencia τₜ de cada medida", "No se satura: l va de −∞ a +∞ y siempre puede seguir subiendo o bajando", "Evita tener que usar un modelo inverso del sensor", "El signo indica directamente si la celda es más probable ocupada (l > 0) o libre (l < 0)", "Hace que las celdas dejen de ser independientes"],
    answer: [0, 1, 3],
    explanation: "Con log odds la actualización recursiva es una suma, rápida y estable, y no se «pega» cerca de 0 o 1 como la probabilidad. l = 0 equivale a P = 0,5. El modelo inverso sigue haciendo falta para calcular τₜ, y la independencia entre celdas es una hipótesis aparte." },
  { id: "L6-c12", lesson: "L6", topic: "Log odds", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "El modelo inverso asigna P = 0,3 a una celda que el haz atraviesa. ¿Qué evidencia τₜ = ln(P/(1−P)) suma esa celda y qué efecto tiene?",
    options: ["τₜ ≈ +0,85: la celda pasa a parecer más ocupada", "τₜ ≈ −0,85: la celda pasa a parecer más libre", "τₜ = 0: la celda no cambia", "τₜ ≈ −1,20: la celda se marca definitivamente como libre"],
    answer: 1,
    explanation: "ln(0,3/0,7) = −0,85: una P menor que 0,5 da un log odds negativo, que empuja la celda hacia «libre». En el impacto, P = 0,9 da ln(0,9/0,1) = +2,19; más allá, P = 0,5 da 0. Nada es «definitivo»: la evidencia se acumula y otra medida la puede cambiar." },
  { id: "L6-c13", lesson: "L6", topic: "Log odds", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Con el prior habitual P(mᵢ) = 0,5, ¿cuánto vale el término l₀ y con qué log odds empieza cada celda?",
    options: ["l₀ = 0 y todas las celdas empiezan en l = 0, es decir, P = 0,5 (no observadas)", "l₀ = 0,5 y las celdas empiezan en P = 0,5", "l₀ = 1 y las celdas empiezan ocupadas", "l₀ = −∞ y las celdas empiezan libres"],
    answer: 0,
    explanation: "l₀ = −ln(0,5/0,5) = −ln 1 = 0. Una celda con l = 0 tiene P = 1 − 1/(1 + e⁰) = 0,5: máxima incertidumbre, espacio no observado (gris)." },

  // L6 · Exámenes anteriores (Wuolah y autoevaluación del campus)
  { id: "L6-w01", lesson: "L6", topic: "Tipos de mapas", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué tipos de mapas se utilizan comúnmente en robótica móvil?",
    options: ["Topológicos, geométricos y semánticos", "Cartográficos, topológicos y grid", "Probabilísticos, vectoriales y geométricos", "Semánticos, probabilísticos y euclidianos"],
    answer: 0,
    explanation: "«Geométricos» agrupa los mapas métricos: landmarks, rejillas de ocupación y mapas 3D. Los topológicos guardan la conectividad entre lugares y los semánticos, el significado de las regiones." },
  { id: "L6-w02", lesson: "L6", topic: "Sensores y mapas", kind: "Teoría", format: "multi", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "¿Qué sensores se suelen emplear con mapas de rejilla (grid), en lugar de con mapas de landmarks? (Marca todos)",
    options: ["Cámaras", "Medidor de intensidad de señal WiFi", "Sensores de ultrasonidos (sonar)", "Escáner láser 2D"],
    answer: [2, 3],
    explanation: "El sonar y el láser miden distancias a lo largo de haces sin identificar qué han tocado: encajan con una rejilla de ocupación. La cámara y el WiFi identifican elementos concretos (puntos con descriptor, antenas), así que se usan con landmarks." },
  { id: "L6-w03", lesson: "L6", topic: "Modelo de observación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué define la función de observación en landmark mapping?",
    options: ["La posición relativa entre un robot y un mapa", "La relación entre la pose del robot, el mapa y las mediciones", "Los puntos clave en una cámara", "Las áreas de ocupación dentro de un grid"],
    answer: 1,
    explanation: "zₖ = h(x, m) + eₖ: h predice qué mediría un sensor perfecto desde la pose x con el mapa m. Relaciona las tres cosas." },
  { id: "L6-w04", lesson: "L6", topic: "Modelo de observación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "En landmark mapping, ¿qué describe la matriz Q?",
    options: ["La matriz de covarianza del sensor", "La posición del robot", "Los valores de ocupación del mapa", "La probabilidad de colisiones"],
    answer: 0,
    explanation: "eₖ ~ N(0, Q): Q es la covarianza del ruido de medida. Con un sensor range-bearing, Q = diag(σ_r², σ_α²)." },
  { id: "L6-w05", lesson: "L6", topic: "Composición", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué significa la expresión m = x ⊕ z_c en landmark mapping?",
    options: ["La transformación de la observación (en el marco del robot) al mapa (marco global)", "La probabilidad de ocupación de una celda", "La actualización de celdas no observadas", "La relación de independencia entre landmarks"],
    answer: 0,
    explanation: "z_c es la observación en cartesianas vista desde el robot; componerla con la pose x da la posición del landmark en el marco global: [x + r·cos(θ+α), y + r·sin(θ+α)]." },
  { id: "L6-w06", lesson: "L6", topic: "Mínimos cuadrados", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué técnica es equivalente al método de mínimos cuadrados cuando el error es gaussiano?",
    options: ["Bayes recursivo", "Estimación de máxima verosimilitud (MLE)", "Filtro de partículas", "Transformada de Fourier"],
    answer: 1,
    explanation: "Con ruido gaussiano, maximizar p(z | m) equivale a minimizar la suma de errores al cuadrado ponderados por Q⁻¹: el logaritmo de la gaussiana es (menos) un error cuadrático." },
  { id: "L6-w07", lesson: "L6", topic: "Mínimos cuadrados", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "Un robot con un sensor range-bearing, z = (r, θ), observa una marca m desde 3 poses diferentes y conocidas. En la estimación de m por mínimos cuadrados, ¿qué dimensión tiene el vector de error total e?",
    options: ["1", "3", "6", "9"],
    answer: 2,
    explanation: "e apila los errores de todas las medidas: cada observación range-bearing aporta 2 números (distancia y ángulo), y hay 3 observaciones: 3 × 2 = 6. No depende de las coordenadas de la pose (eso daría 9)." },
  { id: "L6-w08", lesson: "L6", topic: "Mínimos cuadrados", kind: "Teoría", format: "single", source: "Wuolah · Preguntas de teoría 2.º parcial 2024-25", wuolah: "Preguntas de teoría 2.º parcial 2024-25",
    prompt: "Ahora el sensor solo da la marcación, z = (θ) (bearing-only), y observa la marca m desde 3 poses conocidas. ¿Qué dimensión tiene el vector de error total de mínimos cuadrados?",
    options: ["1", "2", "3", "6"],
    answer: 2,
    explanation: "Cada observación aporta un solo número (el ángulo), así que con 3 observaciones e tiene dimensión 3 × 1 = 3. Con range-bearing serían 6." },
  { id: "L6-w09", lesson: "L6", topic: "Gauss-Newton", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "En landmark mapping, ¿cuál es el objetivo del algoritmo de Gauss-Newton?",
    options: ["Calcular la matriz de covarianza de un mapa", "Resolver ecuaciones no lineales para encontrar la posición de los landmarks", "Convertir coordenadas cartesianas en polares", "Reducir el número de landmarks necesarios en el mapa"],
    answer: 1,
    explanation: "Con el modelo range-bearing, h(m) no es lineal y los mínimos cuadrados no tienen solución cerrada. Gauss-Newton linealiza alrededor de la estimación actual, resuelve el problema lineal (δ = (JᵀQ⁻¹J)⁻¹JᵀQ⁻¹[z − h(m₀)]) e itera." },
  { id: "L6-w10", lesson: "L6", topic: "Batch y recursivo", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué limita el método de mínimos cuadrados en landmark mapping?",
    options: ["No considera secuencias de observaciones: procesa todas las medidas juntas, por lotes", "Solo estima distancias, no ángulos", "No puede integrarse con sensores de visión", "Necesita mapas topológicos como referencia"],
    answer: 0,
    explanation: "LS es una estimación por lotes (batch): con todas las medidas acumuladas calcula una solución. Para ir incorporando observaciones una a una, y usar información previa, se usa la estimación bayesiana recursiva: el filtro de Kalman o el EKF." },
  { id: "L6-w11", lesson: "L6", topic: "Batch y recursivo", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué técnica es mejor para estimar mapas cuando hay información previa?",
    options: ["Mínimos cuadrados", "Bayes recursivo", "Logística predictiva", "Algoritmo greedy"],
    answer: 1,
    explanation: "La estimación bayesiana recursiva usa el posterior anterior como prior: p(m | z₁:ₜ) ∝ p(zₜ | m, xₜ)·p(m | z₁:ₜ₋₁). Mínimos cuadrados es MLE: no incorpora un prior." },
  { id: "L6-w12", lesson: "L6", topic: "EKF de mapping", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "En relación con la creación de mapas de marcas con EKF…",
    options: ["Cuando una observación solo tiene marcas ya vistas, la matriz de covarianza no se modifica", "Cuando en una observación hay marcas nuevas, la matriz de covarianza aumenta de tamaño", "El vector de estado es de tamaño fijo", "Para un mapa 2D, la matriz de covarianzas es de tamaño n×n, siendo n el número de marcas"],
    answer: 1,
    explanation: "Cada marca nueva añade 2 componentes al estado y 2 filas y columnas a la covarianza (2n × 2n en total). Con marcas ya vistas la covarianza sí cambia: la corrección la reduce." },
  { id: "L6-w13", lesson: "L6", topic: "EKF de mapping", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "En un problema de EKF mapping (pose x conocida) con un sensor de error gaussiano, señala la afirmación FALSA:",
    options: ["Aunque el sensor sea muy ruidoso (R grande), se puede tener un mapa preciso con un número suficiente de observaciones", "Cada vez que se re-observa una marca, disminuye la incertidumbre de la estimación", "Al actualizar una marca con una nueva observación, su posición estimada (la media) puede tener más error", "La incertidumbre de la posición estimada de una marca siempre es igual o mayor que R"],
    answer: 3,
    explanation: "Al fusionar observaciones independientes la varianza baja (con N iguales, σ²/N), así que acaba siendo menor que la del sensor. Las otras tres son ciertas: más observaciones dan más precisión, cada corrección reduce la covarianza y una medida mala puede desplazar la media aunque la covarianza baje." },
  { id: "L6-w14", lesson: "L6", topic: "EKF de mapping", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "En un filtro de Kalman extendido, el vector de estado xEst y su covarianza PEst en t−1 son idénticos a los predichos en t (xPred y PPred). La covarianza es diagonal por bloques de 2×2. ¿Qué problema se está abordando?",
    options: ["Localización", "SLAM", "Mapping", "Motion planning"],
    answer: 2,
    explanation: "En mapping el mapa es estático y las poses se conocen: la predicción no cambia nada (xPred = xEst, PPred = PEst). Los bloques 2×2 sin correlaciones son landmarks independientes. En localización o SLAM, la predicción movería la pose y aumentaría la incertidumbre." },
  { id: "L6-w15", lesson: "L6", topic: "Rejilla de ocupación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué se asume en un mapa de ocupación respecto a las celdas?",
    options: ["Que son independientes unas de otras", "Que comparten siempre la misma probabilidad", "Que cambian dinámicamente en tiempo real", "Que solo pueden estar vacías"],
    answer: 0,
    explanation: "P(m | z₁:ₜ, x₁:ₜ) ≈ ∏ P(mᵢ | z₁:ₜ, x₁:ₜ): sin esta hipótesis habría que estimar 2^N mapas posibles. Con ella, cada celda se actualiza con su propio filtro de Bayes binario. Además, el mapa se supone estático." },
  { id: "L6-w16", lesson: "L6", topic: "Rejilla de ocupación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué representa una celda con valor 0 en un mapa de ocupación (OGM)?",
    options: ["Espacio libre", "Espacio observado", "Espacio ocupado", "Espacio desconocido"],
    answer: 0,
    explanation: "Cada celda es una variable binaria: 0 = libre, 1 = ocupada, y se estima P(ocupada). P = 0 es libre (blanco), P = 1 ocupado (negro) y P = 0,5 desconocido (gris). Ojo: la diapositiva 24 habla del valor del píxel en la imagen inversa, que es 1 − P." },
  { id: "L6-w17", lesson: "L6", topic: "Rejilla de ocupación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Cómo se representa el estado inicial de una celda en un mapa de ocupación?",
    options: ["Como ocupada", "Como no observada", "Como espacio libre", "Como una coordenada fija"],
    answer: 1,
    explanation: "Todas las celdas empiezan con P = 0,5 (log odds 0): máxima incertidumbre. Un mapa a medio construir es gris salvo donde ya ha pasado el láser." },
  { id: "L6-w18", lesson: "L6", topic: "Rejilla de ocupación", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Cómo se distingue el espacio no observado en un mapa basado en celdas?",
    options: ["Se representa con un color gris", "Es una región completamente negra", "Está delimitado por bordes", "Tiene valores de coordenadas negativos"],
    answer: 0,
    explanation: "El gris corresponde a P ≈ 0,5, la máxima incertidumbre. El negro es ocupado y el blanco, libre." },
  { id: "L6-w19", lesson: "L6", topic: "Log odds", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué información aporta el log odds en mapas de ocupación?",
    options: ["La distancia euclídea entre celdas ocupadas", "La probabilidad relativa de ocupación", "El área total observada", "La trayectoria más corta entre puntos"],
    answer: 1,
    explanation: "Los odds son P(ocupada)/P(libre): cuánto más probable es una cosa que la otra. Su logaritmo es positivo si la celda es más probable ocupada, negativo si es más probable libre y 0 si da igual." },
  { id: "L6-w20", lesson: "L6", topic: "Rejilla y mapa de puntos", kind: "Teoría", format: "single", source: "Wuolah · Test de Mapping", wuolah: "Test de Mapping",
    prompt: "¿Qué diferencia un mapa de ocupación de uno basado en puntos?",
    options: ["Representa el espacio libre y el no observado", "Utiliza coordenadas absolutas para cada celda", "No incluye probabilidades", "Está diseñado exclusivamente para láser"],
    answer: 0,
    explanation: "Al quedarse solo con las celdas con P > T (el mapa de puntos), el espacio libre y el no observado pasan a ser los dos «ausencia de punto». La rejilla sí los distingue (blanco frente a gris), y eso importa para planificar caminos." },

  // ───────────── L7 · SLAM ─────────────
  { id: "L7-c01", lesson: "L7", topic: "Arquitectura", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En la arquitectura de un sistema SLAM, ¿qué hace el front-end y qué hace el back-end?",
    options: ["El front-end optimiza el grafo; el back-end extrae características", "Los dos hacen lo mismo, uno en línea y otro fuera de línea", "El front-end controla los motores; el back-end lee los sensores", "El front-end construye las restricciones (características, asociación de datos, scan matching, reconocimiento de lugares); el back-end las optimiza"],
    answer: 3,
    explanation: "El front-end convierte los datos de los sensores en restricciones; el back-end estima el estado optimizando el grafo de factores o de poses (incluidos los cierres de bucle). La salida es la trayectoria y el mapa." },
  { id: "L7-c02", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un EKF-SLAM en 2D lleva en su estado la pose del robot y L = 10 landmarks. ¿Qué tamaño tiene su matriz de covarianza?",
    options: ["13 × 13", "20 × 20", "23 × 23", "30 × 30"],
    answer: 2,
    explanation: "dim(s) = 3 + 2L = 3 + 20 = 23: 3 por la pose (x, y, θ) y 2 por cada landmark (x, y). La covarianza es cuadrada del tamaño del estado." },
  { id: "L7-c03", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Cuál es la idea clave que hace funcionar el EKF-SLAM?",
    options: ["Que cada landmark se estima con un EKF independiente", "Que las correlaciones cruzadas entre la pose y los landmarks permiten que observar un solo landmark mejore la pose y todo el mapa", "Que la covarianza es diagonal y se puede invertir fácilmente", "Que la predicción reduce la incertidumbre del mapa"],
    answer: 1,
    explanation: "Pose y landmarks están en un único estado gaussiano con covarianza densa. Gracias a los bloques Σ_xm (y a las correlaciones entre landmarks), corregir con un landmark propaga la información a todo. Estimar cada landmark por separado es el EKF de mapping de L6, con la pose conocida." },
  { id: "L7-c04", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué ocurre en el paso de corrección del EKF-SLAM?",
    options: ["Solo se actualiza la pose del robot", "Solo se actualizan los landmarks observados", "Se actualizan a la vez la pose y el mapa, y la incertidumbre se reduce", "Se añade el ruido del movimiento y la incertidumbre aumenta"],
    answer: 2,
    explanation: "Las observaciones de landmarks conocidos corrigen todo el estado (μ = μ̄ + K(z − h(μ̄)), Σ = (I − KH)Σ̄). Añadir el ruido del movimiento es la predicción, que es la que aumenta la incertidumbre." },
  { id: "L7-c05", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "multi", source: "Nueva",
    prompt: "¿Cuáles son limitaciones del EKF-SLAM? (Marca todas)",
    options: ["La covarianza es densa", "El cálculo crece con el tamaño del mapa", "Se acumulan errores de linealización", "No puede representar correlaciones entre la pose y los landmarks", "El SLAM a gran escala es difícil"],
    answer: [0, 1, 2, 4],
    explanation: "Las cuatro limitaciones de las diapositivas son: covarianza densa, coste que crece con el mapa (cada corrección toca la matriz completa), errores de linealización que se acumulan y mala escalabilidad. Representar las correlaciones cruzadas es justo lo que sí hace, y es su punto fuerte." },
  { id: "L7-c06", lesson: "L7", topic: "Grafos de factores", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En la función de coste del SLAM con grafos, ∑ rᵢᵀ Ωᵢ rᵢ, ¿qué es Ωᵢ?",
    options: ["La matriz de información de la medida, Ωᵢ = Σᵢ⁻¹: pesa más una medida cuanto más precisa es", "La covarianza de la medida", "El jacobiano del residuo", "Una matriz identidad que se usa para normalizar"],
    answer: 0,
    explanation: "Del logaritmo de la gaussiana sale rᵀΣ⁻¹r. A Σ⁻¹ se le llama matriz de información: una medida con poca covarianza tiene mucha información y su residuo pesa mucho en la suma." },
  { id: "L7-c07", lesson: "L7", topic: "Grafos de factores", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En un grafo de factores, ¿qué une un factor de cierre de bucle?",
    options: ["Dos poses consecutivas", "Una pose y un landmark", "Dos poses no consecutivas: es una restricción no local", "Dos landmarks entre sí"],
    answer: 2,
    explanation: "Odometría: poses consecutivas. Observación de landmark: pose–landmark. Cierre de bucle: pose relativa entre poses no consecutivas, al reconocer un lugar ya visitado. Es la restricción que corrige la deriva acumulada." },
  { id: "L7-c08", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Por qué se fija la pose x₀ antes de optimizar un grafo de poses?",
    options: ["Porque es la pose con menos ruido", "Porque todas las restricciones son relativas: sin fijar una referencia, el grafo entero podría trasladarse y girarse sin cambiar el coste", "Para que el grafo tenga menos aristas", "Porque Gauss-Newton solo admite n − 1 variables"],
    answer: 1,
    explanation: "Cada factor dice dónde está una variable respecto a otra, nunca dónde está en el mundo. Esa libertad (gauge freedom) deja el problema sin solución única. Fijar x₀ establece el sistema de referencia." },
  { id: "L7-c09", lesson: "L7", topic: "Redundancia y correlación", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un landmark visto desde x₀, x₁ y x₂ genera las restricciones e₀₁, e₁₂ y e₀₂, con e₀₂ = e₀₁ + e₁₂. ¿Qué problema hay si se añaden las tres al grafo como independientes?",
    options: ["Ninguno: más restricciones siempre mejoran el resultado", "Gauss-Newton no converge con tres restricciones", "El grafo deja de ser disperso", "e₀₂ es redundante: se cuenta dos veces la misma información y el optimizador se vuelve demasiado confiado"],
    answer: 3,
    explanation: "e₀₂ está totalmente determinada por las otras dos. Además, e₀₁ y e₁₂ usan la misma medida desde x₁ y están correlacionadas (Cov = −Σ₁). Se resuelve manteniendo el landmark en el grafo o eliminándolo conservando las correlaciones (Σₑ = JΣ_εJᵀ)." },
  { id: "L7-c10", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Por qué el SLAM con grafos escala mejor que el EKF-SLAM?",
    options: ["Porque cada factor involucra pocas variables, así que la matriz H = JᵀΩJ es dispersa y se resuelve de forma eficiente", "Porque no usa ningún modelo de ruido", "Porque solo guarda la pose actual", "Porque no necesita linealizar"],
    answer: 0,
    explanation: "En el EKF-SLAM la covarianza es densa y cada corrección cuesta del orden del cuadrado del número de landmarks. En el grafo, la hessiana aproximada casi todo son ceros y hay resolvedores dispersos muy eficientes. Sí linealiza (Gauss-Newton) y guarda todas las poses." },
  { id: "L7-c11", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Por qué la optimización de un grafo de poses en 2D o 3D necesita varias iteraciones de Gauss-Newton?",
    options: ["Porque los residuos son no lineales por las rotaciones: una sola resolución del problema linealizado no basta", "Porque cada iteración añade un cierre de bucle nuevo", "Porque la matriz de información cambia en cada iteración", "No las necesita: una iteración da siempre la solución exacta"],
    answer: 0,
    explanation: "La composición de poses tiene senos y cosenos. Se linealiza en x⁽ᵏ⁾, se resuelve (JᵀΩJ)Δx = −JᵀΩr, se actualiza x⁽ᵏ⁺¹⁾ = x⁽ᵏ⁾ ⊕ Δx y se repite hasta que Δx es pequeño. Solo en el ejemplo lineal 1D basta con una resolución." },
  { id: "L7-c12", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Grafo 1D: la odometría dice 1,0 + 1,1 + 0,9 = 3,0 de x₀ a x₃, pero el cierre de bucle mide 2,8. Con pesos iguales, ¿qué hace la optimización?",
    options: ["Ignora el cierre de bucle y deja x₃ = 3,0", "Reparte la discrepancia de 0,2 entre las cuatro restricciones: cada una queda con un residuo de 0,05", "Se fía del cierre de bucle y acorta solo el último tramo a 0,7", "No tiene solución porque las medidas son inconsistentes"],
    answer: 1,
    explanation: "La solución es x₁ = 0,95, x₂ = 2,00 y x₃ = 2,85: cada tramo de odometría se acorta 0,05 y el cierre de bucle se alarga 0,05. Ninguna medida se cumple exactamente, pero el conjunto es el más consistente." },
  { id: "L7-c13", lesson: "L7", topic: "Outliers", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Un SLAM con grafos añade por error un cierre de bucle entre dos lugares parecidos pero distintos. ¿Qué pasa y cómo se evita?",
    options: ["Nada: el optimizador detecta y descarta automáticamente cualquier restricción falsa", "Solo empeora la pose de esos dos lugares", "El mapa sale deformado aunque el optimizador sea correcto; se evita validando los candidatos (consistencia geométrica y de apariencia) y con pérdidas robustas", "Se duplica el número de poses del grafo"],
    answer: 2,
    explanation: "Un optimizador matemáticamente correcto encuentra la configuración que mejor cumple las restricciones, aunque una sea falsa: retuerce toda la trayectoria. Por eso solo deben entrar correspondencias verificadas, y en el back-end se usan costes robustos que reducen el peso de los residuos grandes." },
  { id: "L7-c14", lesson: "L7", topic: "Pérdida robusta", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Por qué la pérdida de Huber reduce el efecto de los outliers frente a mínimos cuadrados?",
    options: ["Porque ignora todos los residuos mayores que δ", "Porque usa la covarianza en vez de la matriz de información", "Porque eleva los residuos a la cuarta potencia", "Porque es cuadrática para residuos pequeños y crece solo linealmente para los grandes, así que un residuo enorme tira menos de la solución"],
    answer: 3,
    explanation: "ρ_LS(d) = d² siempre; ρ_{Huber}(d) = d² si d ≤ δ y 2δd − δ² si d > δ. Las dos son iguales para residuos pequeños; para los grandes, Huber crece más despacio y el outlier domina menos el coste. No los ignora: les quita peso." },
  { id: "L7-c15", lesson: "L7", topic: "Asociación de datos", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Cuál es el orden correcto para añadir un cierre de bucle al grafo?",
    options: ["Buscar candidatos (descriptores, scan matching, reconocimiento de lugares) → verificar su consistencia geométrica → añadir el factor solo si se valida", "Añadir el factor → verificarlo → buscar candidatos", "Optimizar el grafo → buscar candidatos → añadir todos", "Verificar la odometría → añadir todos los candidatos con el mismo peso"],
    answer: 0,
    explanation: "La asociación de datos propone hipótesis; la detección de cierres de bucle las verifica (estima la pose relativa implicada y comprueba que es consistente) y rechaza las ambiguas o inconsistentes. Solo entonces se añade el factor no local." },

  // L7 · Exámenes anteriores
  { id: "L7-w01", lesson: "L7", topic: "Qué es SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué problema resuelve SLAM?",
    options: ["Estimar únicamente la trayectoria del robot", "Localizar el robot y construir simultáneamente un mapa del entorno", "Reducir el ruido en sensores de visión", "Mejorar la precisión de los actuadores"],
    answer: 1,
    explanation: "SLAM = Simultaneous Localization and Mapping: la pose y el mapa son desconocidos y se estiman a la vez, porque están acoplados (los errores de pose afectan al mapa y viceversa)." },
  { id: "L7-w02", lesson: "L7", topic: "Full y Online SLAM", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura); Test de SLAM; Preguntas de teoría 2.º parcial 2024-25",
    prompt: "En relación al problema de Full SLAM…",
    options: ["En Full SLAM se estima el mapa y la pose actual del robot", "En Full SLAM se estima el mapa y todo el camino seguido por el robot", "En Full SLAM el número de marcas del mapa es fijo", "En cada paso de un EKF Full SLAM solo se actualiza o el mapa o la pose"],
    answer: 1,
    explanation: "Full SLAM estima p(x₀:ₜ, m | z₁:ₜ, u₁:ₜ): toda la trayectoria y el mapa. Estimar solo la pose actual es Online SLAM. El mapa crece al descubrir marcas, y la corrección actualiza pose y mapa a la vez." },
  { id: "L7-w03", lesson: "L7", topic: "Full y Online SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "En «Online SLAM», ¿qué se estima?",
    options: ["La trayectoria completa del robot", "Solo la pose más reciente del robot y el mapa", "La posición relativa de los hitos", "Las observaciones futuras"],
    answer: 1,
    explanation: "Online SLAM estima p(xₜ, m | z₁:ₜ, u₁:ₜ): las poses pasadas se marginalizan. Es lo que hace el EKF-SLAM." },
  { id: "L7-w04", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué representa el término sₖ en EKF-SLAM?",
    options: ["Solo las posiciones del robot", "La matriz de covarianza de la pose", "El vector de estado combinado (pose + hitos)", "La trayectoria pasada del robot"],
    answer: 2,
    explanation: "sₖ = [xₖ, m₁, …, m_L]: la pose actual y todos los landmarks en un único estado gaussiano, de dimensión 3 + 2L." },
  { id: "L7-w05", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué se actualiza en la predicción de EKF-SLAM?",
    options: ["Solo los hitos observados", "La pose del robot y la matriz de covarianza", "Todas las observaciones anteriores", "Los valores iniciales de los sensores"],
    answer: 1,
    explanation: "μ̄ₖ = [xₖ₋₁ ⊕ uₖ; mₖ₋₁]: solo cambia la pose (el mapa es estático). La covarianza se actualiza con Σ̄ = GΣGᵀ + VΣᵤVᵀ y normalmente aumenta." },
  { id: "L7-w06", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué se asume en EKF-SLAM respecto al mapa?",
    options: ["Que cambia dinámicamente con el tiempo", "Que es estático y no cambia", "Que solo las áreas observadas son relevantes", "Que los hitos son independientes entre sí"],
    answer: 1,
    explanation: "Por eso la predicción copia los landmarks tal cual. Los hitos no son independientes: en EKF-SLAM están correlacionados entre sí y con la pose." },
  { id: "L7-w07", lesson: "L7", topic: "EKF-SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué ventaja tiene EKF-SLAM respecto a otros métodos?",
    options: ["Su simplicidad en sistemas con pocos hitos", "No requiere datos previos para inicializar el mapa", "Funciona mejor con datos odométricos ruidosos", "Permite un cálculo rápido de mapas dinámicos"],
    answer: 0,
    explanation: "Es conceptualmente sencillo y funciona bien con pocos landmarks. Con muchos, la covarianza densa lo hace caro, y por eso el SLAM a gran escala usa grafos." },
  { id: "L7-w08", lesson: "L7", topic: "Jacobiano", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura); Preguntas de teoría 2.º parcial 2024-25",
    prompt: "En Online EKF-SLAM en el plano, con un sensor range-only (solo da la distancia a la marca), ¿cuál es la dimensión del jacobiano de la función de observación de cada marca? (L: nº de marcas en el vector de estado; M: nº de marcas observadas en esa iteración)",
    options: ["3 × 2M", "2 × 2L", "1 × (3 + 2L)", "1 × (3 + 2M)"],
    answer: 2,
    explanation: "Una fila por cada número medido (solo la distancia: 1) y una columna por cada componente del estado (3 de la pose + 2 por cada una de las L marcas del estado). Casi todo son ceros: solo las columnas de la pose y de la marca observada son distintas de cero. Con range-bearing serían 2 filas." },
  { id: "L7-w09", lesson: "L7", topic: "Covarianza", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura); Preguntas de teoría 2.º parcial 2024-25",
    prompt: "Sea Σ = [[Σₓ, Σₓₘ], [Σₓₘᵀ, Σₘ]] la matriz de covarianzas en un problema de (online) SLAM en 2D. Según la autoevaluación del campus:",
    options: ["Σₓₘᵀ es cero en las filas de las marcas observadas por primera vez", "Σₓₘ indica la correlación entre la pose y las marcas que se observan por primera vez", "Σₓₘ es de dimensión 3 × nº de marcas", "Σₓₘᵀ es cero en las filas de las marcas re-observadas"],
    answer: 0,
    explanation: "Es la respuesta que da el campus: la marca nueva se añade con un bloque diagonal [[Σ, 0], [0, Q_new]], como en el EKF de mapping, sin correlación inicial con la pose. Σₓₘ es de 3 × 2L (dos columnas por marca), y las marcas re-observadas sí están correlacionadas. Nota: en un EKF-SLAM completo (Thrun) la marca nueva ya nace correlacionada con la pose; para el examen, quédate con la respuesta del campus." },
  { id: "L7-w10", lesson: "L7", topic: "Cierre de bucle", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué significa «loop closure» en SLAM?",
    options: ["La actualización de hitos no observados", "La reducción de incertidumbre al re-observar hitos conocidos", "La eliminación de datos redundantes en el mapa", "El cierre de trayectorias no optimizadas"],
    answer: 1,
    explanation: "Re-observar un lugar o landmark visto hace tiempo añade una restricción no local que corrige la deriva acumulada y reduce la incertidumbre de la pose y del mapa." },
  { id: "L7-w11", lesson: "L7", topic: "Cierre de bucle", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura); Preguntas de teoría 2.º parcial 2024-25",
    prompt: "En relación al cierre de bucle en Online SLAM…",
    options: ["Disminuye la incertidumbre de toda la trayectoria del robot", "Se re-observan marcas ya existentes en el mapa después de un cierto tiempo sin ser observadas", "Aumenta la incertidumbre de las marcas re-observadas", "Ocurre cuando la pose del robot coincide con una pose previa"],
    answer: 1,
    explanation: "Online SLAM no guarda la trayectoria, así que no corrige «toda la trayectoria»: corrige la pose actual y el mapa. La incertidumbre de las marcas re-observadas baja, y no hace falta volver a la misma pose: basta con reconocer marcas ya vistas." },
  { id: "L7-w12", lesson: "L7", topic: "Cierre de bucle", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué sucede si no se detecta un «loop closure» en SLAM?",
    options: ["La incertidumbre del sistema aumenta", "Se pierde información del entorno", "Se duplican los hitos en el mapa", "El robot no puede estimar su trayectoria"],
    answer: 0,
    explanation: "Sin cierres de bucle solo hay odometría y landmarks nuevos: la deriva se acumula y la incertidumbre no deja de crecer. Se sigue estimando una trayectoria, pero cada vez peor." },
  { id: "L7-w13", lesson: "L7", topic: "Cierre de bucle", kind: "Teoría", format: "multi", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "Una gráfica muestra el determinante de la covarianza de la posición del robot durante un EKF-SLAM: crece poco a poco, tiene dos picos bruscos hacia las iteraciones 150 y 165, y cae casi a cero hacia la 168. ¿Qué afirmaciones son ciertas? (Marca todas)",
    options: ["Las bajadas del determinante se deben a la observación de landmarks que el robot ya había visto antes", "La figura es errónea: el determinante (la incertidumbre) nunca puede decrecer en EKF-SLAM", "El aumento brusco se debe a que el robot no observa ningún landmark", "Hasta la iteración 80 el robot no vio ningún landmark"],
    answer: [0, 2],
    explanation: "Sin observaciones solo hay predicción y la incertidumbre sube deprisa; al re-observar landmarks conocidos (cierre de bucle), la corrección la hace caer. Que el determinante esté bajo al principio no significa que no viera landmarks: al contrario, verlos lo mantiene bajo." },
  { id: "L7-w14", lesson: "L7", topic: "Graph SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué representa el método GraphSLAM?",
    options: ["Una técnica para online SLAM", "Un modelo basado en nodos y arcos que optimiza posiciones e hitos", "Un filtro de partículas para reducir ruido", "Un método para mapeo estático"],
    answer: 1,
    explanation: "Las poses y los landmarks son los nodos (variables) y las medidas, los arcos (restricciones). Se busca la configuración que mejor cumple todas. Como estima todas las poses, resuelve Full SLAM, no Online." },
  { id: "L7-w15", lesson: "L7", topic: "Graph SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué es un «arco» en GraphSLAM?",
    options: ["Una conexión entre dos nodos que representa una restricción", "Una estimación de la covarianza de la pose", "La relación entre el mapa y las observaciones", "La distancia entre hitos consecutivos"],
    answer: 0,
    explanation: "Cada medida (odometría, observación de un landmark, cierre de bucle) une las variables de las que depende y restringe su configuración relativa. En el grafo de factores se dibuja como un factor." },
  { id: "L7-w16", lesson: "L7", topic: "Graph SLAM", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué información es fundamental para construir un arco en GraphSLAM?",
    options: ["Observaciones comunes o datos odométricos", "Posiciones iniciales de los hitos", "El ruido de los sensores utilizados", "La orientación inicial del robot"],
    answer: 0,
    explanation: "Las restricciones de pose relativa salen de la odometría, del registro de scans o de observaciones comunes (cierres de bucle)." },
  { id: "L7-w17", lesson: "L7", topic: "Pose Graph", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué diferencia a Pose GraphSLAM de GraphSLAM?",
    options: ["Pose GraphSLAM optimiza solo las poses del robot", "Pose GraphSLAM incluye los hitos en su modelo", "Pose GraphSLAM no utiliza arcos", "Pose GraphSLAM utiliza solo información odométrica"],
    answer: 0,
    explanation: "En Pose GraphSLAM los landmarks no son variables: su información se convierte en restricciones de pose relativa entre poses (o se marginalizan). Usa odometría y también registro de scans y cierres de bucle." },
  { id: "L7-w18", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué técnica se utiliza para resolver las ecuaciones de GraphSLAM?",
    options: ["El algoritmo de Gauss-Newton", "La transformada de Hough", "El filtro de partículas", "Un modelo bayesiano jerárquico"],
    answer: 0,
    explanation: "Se minimiza ∑ rᵀΩr linealizando los residuos, resolviendo (JᵀΩJ)Δx = −JᵀΩr y actualizando las poses hasta que convergen." },
  { id: "L7-w19", lesson: "L7", topic: "Optimización del grafo", kind: "Teoría", format: "single", source: "Wuolah · Test de SLAM", wuolah: "Test de SLAM",
    prompt: "¿Qué sucede cuando existen inconsistencias en los bucles de GraphSLAM?",
    options: ["Aumenta el error cuadrático", "Se eliminan los nodos redundantes", "Se optimizan los hitos observados", "El mapa se reinicia automáticamente"],
    answer: 0,
    explanation: "Si la odometría y el cierre de bucle no cuadran, no se pueden cumplir todas las restricciones a la vez: el coste ∑ rᵀΩr no puede llegar a cero. El optimizador reparte el error entre las restricciones." },

  // ───────────── L8 · Planificación del movimiento ─────────────
  { id: "L8-c01", lesson: "L8", topic: "Camino y trayectoria", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué diferencia una trayectoria de un camino (path)?",
    options: ["El camino incluye las velocidades y la trayectoria no", "La trayectoria q(t) incluye el tiempo (dónde estar en cada instante); el camino q(s) es solo la ruta geométrica", "Son lo mismo con distinto nombre", "El camino tiene en cuenta los obstáculos y la trayectoria no"],
    answer: 1,
    explanation: "Path planning responde «¿por dónde?» con q(s), s ∈ [0, 1]. Trajectory planning responde «¿por dónde y cuándo?» con q(t), respetando restricciones cinemáticas y dinámicas. El control (u = [v, ω]) responde «¿cómo lo ejecuto?»." },
  { id: "L8-c02", lesson: "L8", topic: "C-space", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué es el espacio de configuraciones libre, C_free?",
    options: ["El espacio del mundo sin obstáculos, sin tener en cuenta el robot", "El conjunto de poses que el robot ha visitado", "El conjunto de poses del robot que no producen colisión; depende de la geometría del robot y de los obstáculos", "La zona del mapa que todavía no se ha observado"],
    answer: 2,
    explanation: "C es el conjunto de todas las poses q del robot. C_free son las que no chocan. En el C-space el robot es un punto y los obstáculos se «engordan» (C-obstáculos) para compensar su forma." },
  { id: "L8-c03", lesson: "L8", topic: "C-space", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Cómo se construye el C-space de un robot circular?",
    options: ["Se expanden los obstáculos con el radio del robot y el robot pasa a ser un punto; la orientación no importa, así que es 2D", "Se encogen los obstáculos con el radio del robot", "Hace falta un C-space 3D (x, y, θ), porque el círculo cambia al girar", "El C-space es igual al espacio de trabajo"],
    answer: 0,
    explanation: "Un círculo girado es el mismo círculo: no hace falta la dimensión θ. C = W solo para un robot puntual. El C-space 3D hace falta para robots poligonales, cuya forma barrida depende de la orientación." },
  { id: "L8-c04", lesson: "L8", topic: "C-space", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Se encuentra un camino libre de colisiones en el C-space de un robot diferencial. ¿Es seguro que el robot puede seguirlo?",
    options: ["Sí, porque en el C-space ya se tiene en cuenta todo", "Sí, siempre que el camino sea continuo", "No: un camino libre de colisiones no es necesariamente cinemáticamente factible, por las restricciones no holonómicas", "No, porque el C-space ignora los obstáculos"],
    answer: 2,
    explanation: "El robot diferencial no puede desplazarse de lado. Un camino que exige movimiento lateral, o acabar con una orientación concreta tras un giro imposible, no es ejecutable aunque no choque con nada." },
  { id: "L8-c05", lesson: "L8", topic: "C-space", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Para un robot rectangular que puede girar, se expande cada obstáculo con el robot en todas las orientaciones a la vez (el peor caso). ¿Qué problema tiene?",
    options: ["Ninguno, es la solución estándar", "Es demasiado conservador: puede bloquear pasos estrechos por los que el robot cabría girándose; por eso se usa un C-space 3D (x, y, θ)", "Deja pasar al robot por huecos donde choca", "Solo sirve para robots circulares"],
    answer: 1,
    explanation: "La expansión de una figura por otra es la suma de Minkowski, y su forma depende de la orientación. El peor caso usa la unión de todas, y cierra huecos que el robot podría atravesar orientándose bien. En el C-space 3D cada orientación tiene su propio C-obstáculo." },
  { id: "L8-c06", lesson: "L8", topic: "Planificación global", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Cuál es el orden del proceso típico de planificación global?",
    options: ["Buscar el camino → representar el espacio → controlar", "Controlar → localizar → planificar", "Refinar → buscar → representar", "Representar el espacio de búsqueda → buscar el camino → refinarlo (suavizado, factibilidad, trayectoria)"],
    answer: 3,
    explanation: "Primero se modela C_free (rejilla, visibilidad, Voronoi, PRM…), después se busca un camino discreto de q_start a q_goal (BFS, Dijkstra, A*) y por último se mejora para poder ejecutarlo." },
  { id: "L8-c07", lesson: "L8", topic: "Representaciones", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué pareja método–familia de representación es INCORRECTA?",
    options: ["Diagrama de Voronoi – basada en geometría", "Rejilla de ocupación – basada en rejilla", "PRM – basada en geometría", "Grafo de visibilidad – basada en geometría"],
    answer: 2,
    explanation: "El PRM es basado en muestreo (como RRT y RRT*): genera configuraciones aleatorias en C_free y las conecta. Visibilidad y Voronoi aprovechan la geometría de los obstáculos; las rejillas discretizan el espacio." },
  { id: "L8-c08", lesson: "L8", topic: "Visibilidad y Voronoi", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué diferencia el camino de un grafo de visibilidad del de un diagrama de Voronoi?",
    options: ["Visibilidad da el camino más corto, pero roza los obstáculos; Voronoi mantiene la máxima distancia a los obstáculos, a costa de un camino más largo", "Voronoi da el camino más corto y visibilidad el más seguro", "Los dos dan el mismo camino", "Visibilidad solo funciona en rejillas"],
    answer: 0,
    explanation: "El grafo de visibilidad une vértices de los polígonos que se ven entre sí: el camino va de esquina a esquina. El diagrama de Voronoi tiene aristas equidistantes a los obstáculos más cercanos: el camino va por el medio." },
  { id: "L8-c09", lesson: "L8", topic: "Descomposición en celdas", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Al convertir una rejilla en un grafo para planificar, ¿qué son los nodos y las aristas?",
    options: ["Los nodos son los obstáculos y las aristas, los huecos entre ellos", "Cada celda es un nodo; las aristas unen celdas adyacentes, y las celdas de obstáculo no tienen aristas", "Los nodos son los vértices de los obstáculos", "Cada fila de la rejilla es un nodo"],
    answer: 1,
    explanation: "Así cualquier búsqueda en grafos (BFS, Dijkstra, A*) funciona sobre la rejilla. En la descomposición en celdas, además, se calcula un mapa de distancias desde el destino y se baja por él desde el inicio." },
  { id: "L8-c10", lesson: "L8", topic: "PRM", kind: "Teoría", format: "multi", source: "Nueva",
    prompt: "Sobre los mapas de carreteras probabilísticos (PRM), ¿qué afirmaciones son correctas? (Marca todas)",
    options: ["En la construcción se muestrean configuraciones sin colisión y se conectan las cercanas, descartando las aristas que cortan obstáculos", "La construcción se hace una vez (offline) y el mapa sirve para muchas consultas", "En cada consulta se conectan el inicio y el destino al mapa y se busca un camino con Dijkstra o A*", "La solución depende de cuántos nodos (n) se generan y de cuánta conectividad (k) se quiere", "Siempre da el camino óptimo exacto"],
    answer: [0, 1, 2, 3],
    explanation: "El PRM tiene una fase de construcción (offline, reutilizable) y una de consulta (online). Como los nodos son aleatorios, el camino depende de la muestra (n, k): no garantiza el óptimo exacto." },
  { id: "L8-c11", lesson: "L8", topic: "A*", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En A*, f(n) = g(n) + h(n). ¿Qué es g(n)?",
    options: ["El coste acumulado desde el inicio hasta n por el mejor camino encontrado hasta ahora", "Una estimación de lo que falta hasta el destino", "El número de vecinos de n", "La distancia de n al obstáculo más cercano"],
    answer: 0,
    explanation: "g(n) es lo ya recorrido; h(n) es la heurística, una estimación de lo que falta, que decide el orden en que se visitan los nodos. A* expande primero el nodo con menor f." },
  { id: "L8-c12", lesson: "L8", topic: "A*", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿En qué algoritmo se convierte A* si la heurística vale h(n) = 0 para todos los nodos?",
    options: ["En una búsqueda en anchura (BFS)", "En un PRM", "En una búsqueda voraz (greedy)", "En el algoritmo de Dijkstra"],
    answer: 3,
    explanation: "Con h = 0, f = g: se expande siempre el nodo con menor coste acumulado, que es justo Dijkstra. La heurística sirve para dirigir la búsqueda hacia el destino y explorar menos nodos." },
  { id: "L8-c13", lesson: "L8", topic: "A*", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Desde el inicio, A* puede ir al nodo a (arista de coste 1,5, h(a) = 4) o al nodo d (arista de coste 2, h(d) = 4,5). ¿Cuál expande primero?",
    options: ["d, porque su arista es más larga", "d, porque h(d) es mayor", "a, porque f(a) = 5,5 es menor que f(d) = 6,5", "Los dos a la vez, porque tienen el mismo coste"],
    answer: 2,
    explanation: "f(a) = g(a) + h(a) = 1,5 + 4 = 5,5 y f(d) = 2 + 4,5 = 6,5. Se expande el nodo con menor f: a es más prometedor teniendo en cuenta lo recorrido y lo que falta." },
  { id: "L8-c14", lesson: "L8", topic: "Planificación local", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué diferencia la navegación reactiva de la planificación local predictiva?",
    options: ["La reactiva usa el mapa global y la predictiva no", "La reactiva responde directamente a las observaciones, sin predecir el movimiento futuro ni necesitar mapa local; la predictiva simula y evalúa movimientos candidatos", "La predictiva no tiene en cuenta los obstáculos", "No hay diferencia"],
    answer: 1,
    explanation: "Reactiva: campos potenciales. Predictiva: trajectory rollout y DWA, que suelen usar un mapa local (costmap), predicen trayectorias candidatas y eligen el mejor comando factible." },
  { id: "L8-c15", lesson: "L8", topic: "Campos potenciales", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "Con U_att = ½·k_att·‖p − p_goal‖², ¿cómo es la fuerza atractiva F_att = −∇U_att?",
    options: ["Constante, apuntando siempre al norte", "Nula salvo cerca del destino", "Inversamente proporcional a la distancia al destino", "−k_att·(p − p_goal): apunta al destino y es proporcional a la distancia, así que se anula al llegar"],
    answer: 3,
    explanation: "El gradiente de ½k·d² es k·d·∇d = k·(p − p_goal). Con el signo menos, la fuerza apunta de p hacia p_goal y crece linealmente con la distancia. El robot «rueda cuesta abajo» hacia el mínimo, que está en el destino." },
  { id: "L8-c16", lesson: "L8", topic: "Campos potenciales", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Cómo se comporta el potencial repulsivo U_rep de un obstáculo?",
    options: ["Crece hacia infinito al acercarse al obstáculo y vale 0 si el obstáculo está más lejos que d₀", "Es igual en todo el espacio", "Es máximo lejos del obstáculo", "Atrae al robot hacia el obstáculo más cercano"],
    answer: 0,
    explanation: "U_rep = ½·k_rep·(1/d − 1/d₀)² si d ≤ d₀ y 0 si d > d₀: es una barrera alrededor del obstáculo sin influencia lejana. Con un láser, d es cada distancia medida y las fuerzas de todos los haces se suman." },
  { id: "L8-c17", lesson: "L8", topic: "Campos potenciales", kind: "Teoría", format: "multi", source: "Nueva",
    prompt: "¿Cuáles son limitaciones de los campos potenciales? (Marca todas)",
    options: ["Tratan el robot como un punto que vuela libre e ignoran su forma y su cinemática", "Mínimos locales: las fuerzas se cancelan (F = 0) antes del destino y el robot queda atrapado", "Oscilaciones en pasillos estrechos", "Necesitan un mapa global del entorno", "No pueden usar los datos de un láser"],
    answer: [0, 1, 2],
    explanation: "Son las tres limitaciones de las diapositivas. Un obstáculo en forma de U entre el robot y el destino es el ejemplo típico de mínimo local. No necesitan mapa: el potencial se genera a partir de la observación (por ejemplo, cada haz del láser)." },
  { id: "L8-c18", lesson: "L8", topic: "Trajectory rollout", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En trajectory rollout se predice cada comando (v, ω) durante 2 s y el planificador se ejecuta cada 0,1 s. ¿Qué se hace con el comando elegido?",
    options: ["Se ejecuta durante los 2 s completos", "Se guarda para el siguiente objetivo", "Se ejecuta solo hasta el siguiente ciclo (0,1 s) y se vuelve a planificar con la información nueva: horizonte deslizante", "Se usa solo si coincide con el camino global"],
    answer: 2,
    explanation: "Receding horizon: se mira lejos para elegir bien, pero solo se ejecuta un trocito antes de replanificar. Los candidatos se propagan con el modelo de velocidad y se puntúan por cercanía al destino, seguimiento del camino y distancia a los obstáculos." },
  { id: "L8-c19", lesson: "L8", topic: "DWA", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "En el Dynamic Window Approach, V_r = V_s ∩ V_a ∩ V_d. ¿Qué es V_a?",
    options: ["Las velocidades permitidas por los límites del robot", "Las velocidades seguras: desde ellas el robot puede frenar antes de chocar", "Las velocidades alcanzables desde la actual en un periodo de control", "Las velocidades que llevan directamente al destino"],
    answer: 1,
    explanation: "V_s: límites del robot. V_a: restricción de frenado (collision-free stopping). V_d: ventana dinámica, alcanzables con la aceleración desde (v₀, ω₀). V_r: la intersección, donde se buscan los candidatos." },
  { id: "L8-c20", lesson: "L8", topic: "DWA", kind: "Teoría", format: "single", source: "Nueva",
    prompt: "¿Qué tres objetivos equilibra la puntuación del DWA, G(v, ω) = α·G_h + β·G_c + γ·G_v?",
    options: ["Orientación hacia el destino, distancia a los obstáculos y velocidad", "Coste acumulado, heurística y distancia", "Fuerza atractiva, fuerza repulsiva y fricción", "Número de nodos, conectividad y longitud"],
    answer: 0,
    explanation: "G_h (heading): alineación con la dirección del destino. G_c (clearance): distancia mínima a los obstáculos en la trayectoria predicha. G_v (velocity): preferencia por ir rápido. Se elige el (v, ω) de V_r con mayor G." },

  // L8 · Exámenes anteriores
  { id: "L8-w01", lesson: "L8", topic: "Global y local", kind: "Teoría", format: "multi", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "Navegación global frente a navegación local. ¿Qué características corresponden a la navegación LOCAL? (Marca todas)",
    options: ["Su entrada son las observaciones de los sensores", "Se ejecuta con alta frecuencia", "Su entrada es el mapa", "Se ejecuta con baja frecuencia"],
    answer: [0, 1],
    explanation: "Local: observaciones y alta frecuencia (cada ciclo de control), para esquivar obstáculos cercanos. Global: mapa y baja frecuencia (se replanifica si el camino se bloquea), para calcular el camino largo hasta el destino." },
  { id: "L8-w02", lesson: "L8", topic: "C-space", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "El C-space depende de…",
    options: ["El tipo de sensor del robot", "El tipo de configuración cinemática del robot (bicicleta, tipo coche, omnidireccional…)", "La velocidad del robot", "La forma del robot"],
    answer: 3,
    explanation: "C_free lo determinan la geometría del robot y los obstáculos. La cinemática no cambia qué poses chocan, sino qué caminos dentro del C-space son factibles. El sensor y la velocidad no influyen." },
  { id: "L8-w03", lesson: "L8", topic: "Navegación reactiva", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "En relación a la navegación reactiva…",
    options: ["El campo de visión del sensor no afecta al algoritmo reactivo", "La salida de un algoritmo reactivo son poses absolutas del robot", "Un algoritmo de navegación reactiva necesita el mapa del entorno", "La salida de un algoritmo reactivo son comandos de movimiento a las ruedas (o de velocidad del robot)"],
    answer: 3,
    explanation: "Un algoritmo reactivo responde a lo que ve en cada momento con un comando de velocidad. No necesita mapa, y precisamente por eso le afecta el campo de visión: solo reacciona a los obstáculos que el sensor detecta." },
  { id: "L8-w04", lesson: "L8", topic: "Campos potenciales", kind: "Teoría", format: "single", source: "Wuolah · Autoevaluación del campus 2024-25", wuolah: "Autoevaluación del campus 2024-25 (Mapping → Arquitectura)",
    prompt: "En relación a los campos potenciales (potential fields)…",
    options: ["El campo de fuerzas atrayente lo genera el espacio libre", "Las fuerzas aplicadas sobre el robot lo empujan hacia el potencial mínimo", "El campo potencial son vectores que atraen hacia el destino (goal)", "La suma del campo atrayente y del de repulsión nunca puede ser cero"],
    answer: 1,
    explanation: "F = −∇U apunta cuesta abajo, hacia el mínimo del potencial (el destino). El campo atractivo lo genera el destino, no el espacio libre; el potencial tiene también una parte repulsiva (no solo atrae); y la suma sí puede ser cero: es el problema de los mínimos locales." },

  // ───────────── P6.3 · Mapas de rejilla de ocupación ─────────────
  { id: "P63-c01", lesson: "P6.3", topic: "Planteamiento", kind: "Práctica", format: "single", source: "Práctica 6.3",
    prompt: "En el mapeado del notebook 6.3, ¿qué se conoce y qué se estima?",
    options: ["Se conoce el mapa; se estima la pose del robot", "Se conocen los comandos u₁:ₜ; se estiman las poses y el mapa a la vez", "Se conocen las poses y las observaciones; se estima P(mᵢ | z₁:ₜ, x₁:ₜ) de cada celda", "Se conocen las celdas ocupadas; se estiman las observaciones"],
    answer: 2,
    explanation: "Es el problema inverso a la localización: con poses conocidas no hacen falta los comandos y solo se estima la ocupación de cada celda, suponiendo que las celdas son independientes." },
  { id: "P63-c02", lesson: "P6.3", topic: "Rejilla", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 20)",
    prompt: "OccupancyGridMap(14, 12, 0.1) crea un mapa de 14 m de ancho y 12 m de alto. ¿Qué devuelve grid_map.map.shape?",
    options: ["(140, 120)", "(120, 140)", "(12, 14)", "(1200, 1400)"],
    answer: 1,
    explanation: "El alto da las filas (12/0,1 = 120) y el ancho, las columnas (14/0,1 = 140). NumPy devuelve (filas, columnas)." },
  { id: "P63-c03", lesson: "P6.3", topic: "Log odds", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 46)",
    prompt: "¿Por qué l_0 = −ln(p_occupied/p_free) vale 0 en el notebook y qué implica?",
    options: ["Porque las celdas empiezan libres", "Porque el sensor no tiene ruido", "Porque log odds solo se usa al final para umbralizar", "Porque el prior es 0,5 y ln(1) = 0: la rejilla arranca en P = 0,5 y l_0 no altera las sumas"],
    answer: 3,
    explanation: "Con P(mᵢ) = 0,5 los odds valen 1 y su logaritmo, 0. Por eso log_odds se inicializa a ceros y probabilities a 0,5." },
  { id: "P63-c05", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 40)",
    prompt: "Las celdas detrás del impacto (ρ > d y f < 0,5) reciben 0,5. ¿Qué efecto tienen en el mapa?",
    options: ["Se marcan como libres", "Se marcan como ocupadas", "Ninguno: τ = ln(0,5/0,5) = 0 y la celda conserva su valor", "Se reinician a 0,5 aunque ya tuvieran información"],
    answer: 2,
    explanation: "El láser no ve detrás del obstáculo. Sumar 0 en log odds no cambia la celda, así que el interior de los objetos sigue gris." },
  { id: "P63-c06", lesson: "P6.3", topic: "Ray tracing", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 32)",
    prompt: "¿Por qué se pasan a ray_tracing() índices truncados con int() en lugar de x/resolution como flotante?",
    options: ["Porque ray_tracing no acepta números negativos", "Porque ray_tracing redondea con round(): el extremo 66,52 acabaría en la celda 67 en vez de 66", "Porque int() convierte metros en celdas sin dividir", "Porque así la recta tiene siempre 10 celdas"],
    answer: 1,
    explanation: "La celda que contiene un punto es la parte entera de x/res. Con flotantes, ray_tracing aplica round() y las celdas finales no coinciden con las esperadas." },
  { id: "P63-c07", lesson: "P6.3", topic: "Extremos de los haces", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 24)",
    prompt: "En beams_endpoints(), ¿cuándo se ejecuta el else del bucle for _ in range(max_attempts+1)?",
    options: ["En cada iteración en la que el extremo cae fuera", "Siempre después del primer intento", "Nunca: es código muerto", "Solo si el bucle termina sin break: ningún extremo cayó dentro del mapa y se usa la posición del robot"],
    answer: 3,
    explanation: "En Python, el else de un for se ejecuta cuando el bucle acaba sin break. Es el caso extremo en que reducir Δd no basta." },
  { id: "P63-c08", lesson: "P6.3", topic: "Pipeline", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 57)",
    prompt: "¿En qué orden procesa process_new_observation() una observación?",
    options: ["Modelo inverso → extremos → probabilidades → log odds", "Log odds → celdas → extremos → umbrales", "Extremos → celdas (Bresenham) → modelo inverso → log odds → probabilidades", "Celdas → extremos → log odds → modelo inverso"],
    answer: 2,
    explanation: "Primero se calculan los extremos de los haces, después las celdas que recorren y su probabilidad según el modelo inverso. Con eso se suman los log odds y se convierten en probabilidades." },
  { id: "P63-c09", lesson: "P6.3", topic: "move_robot()", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 57)",
    prompt: "¿Por qué move_robot() declara global robot_pose?",
    options: ["Para que tcomp sea más rápido", "Porque reasigna robot_pose; sin global sería local y fallaría al leerla en tcomp(robot_pose, u)", "Porque las variables NumPy no pueden ser locales", "Para que el láser cambie de pose automáticamente"],
    answer: 1,
    explanation: "Al asignar una variable dentro de una función, Python la trata como local. Leerla antes de asignarla da UnboundLocalError." },
  { id: "P63-c10", lesson: "P6.3", topic: "Resultados", kind: "Práctica", format: "single", source: "Práctica 6.3 (celda 61)",
    prompt: "En el mapa final aparecen rayas blancas dentro de la mesa. ¿Cuál es la causa?",
    options: ["Laser2D falla con el haz de ángulo absoluto exactamente π y atraviesa el obstáculo", "El modelo inverso asigna 0,2 a las celdas detrás del impacto", "log_odds está indexado al revés", "El umbral inferior 0,3 es demasiado alto"],
    answer: 0,
    explanation: "Desde (11,5, 4,5, π/2), el haz 179 mide 0,50 m y el 180 mide 2,0 m: la comprobación sign(phi) == sign(phi_m) falla entre π y −π, y las celdas del interior se marcan libres." },
  { id: "P63-n01", lesson: "P6.3", topic: "Rejilla", kind: "Práctica", format: "numeric", source: "Práctica 6.3",
    prompt: "¿Cuántas celdas tiene una rejilla de 14 m × 12 m con resolución 0,1 m?",
    answer: 16800, tol: 0,
    explanation: "120 filas × 140 columnas = 16 800 celdas." },
  { id: "P63-n02", lesson: "P6.3", topic: "Índices", kind: "Práctica", format: "numeric", source: "Práctica 6.3 (celda 32)",
    prompt: "Con resolución 0,1 m, ¿qué índice x de celda calcula get_cells_to_update() para un robot en x = 3,27 m?",
    answer: 32, tol: 0,
    explanation: "int(3,27/0,1) = int(32,7) = 32. Se trunca, no se redondea." },
  { id: "P63-n05", lesson: "P6.3", topic: "Ray tracing", kind: "Práctica", format: "numeric", source: "Práctica 6.3 (celda 34)",
    prompt: "¿Cuántas celdas devuelve el algoritmo de Bresenham del notebook entre las celdas (50, 40) y (79, 25)?",
    answer: 30, tol: 0,
    explanation: "Se avanza por el eje dominante: max(|79−50|, |25−40|) + 1 = max(29, 15) + 1 = 30, como el segundo haz de prueba." },
  { id: "P63-n07", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "numeric", source: "Práctica 6.3 (celda 40)",
    prompt: "σ = 0,4, l_th = 0,2. Una celda está 1 celda antes del impacto (ρ − d = −1). ¿Qué probabilidad le asigna el modelo inverso?",
    answer: 0.2, tol: 0.0001,
    explanation: "f = 0,9974·exp(−0,5/0,16) = 0,0438 < 0,2 y ρ < d, así que se asigna l_th = 0,2 (libre)." },
  { id: "P63-n08", lesson: "P6.3", topic: "Log odds", kind: "Práctica", format: "numeric", source: "Práctica 6.3 (celda 48)",
    prompt: "¿Qué log odds τ suma una celda a la que el modelo inverso asigna P = 0,2? Redondea a 4 decimales.",
    answer: -1.3863, tol: 0.0005,
    explanation: "τ = ln(0,2/0,8) = ln(0,25) = −1,3863. Es el −1,38629436 de la salida esperada de la celda 48." },
  { id: "P63-z01", lesson: "P6.3", topic: "Rejilla", kind: "Práctica", format: "cloze", source: "Práctica 6.3 (celda 18)",
    prompt: "Completa el constructor de OccupancyGridMap.",
    code: "rows, cols = int(round({{0}} / resolution)), int(round({{1}} / resolution))\nself.map = np.ones((rows, cols))\nself.log_odds = np.{{2}}((rows, cols))\nself.probabilities = np.full((rows, cols), {{3}})",
    blanks: [["height"], ["width"], ["zeros"], ["0.5", ".5"]],
    explanation: "El alto da las filas y el ancho, las columnas. Log odds 0 equivale a P = 0,5." },
  { id: "P63-z04", lesson: "P6.3", topic: "Log odds", kind: "Práctica", format: "cloze", source: "Práctica 6.3 (celda 46)",
    prompt: "Completa la actualización de log odds de una celda (x, y).",
    code: "tau_t = np.log(p_occupied / ({{0}} - p_occupied))\ngrid_map.log_odds[traversed_cell[{{1}}]][traversed_cell[{{2}}]] {{3}} tau_t + l_0",
    blanks: [["1"], ["1"], ["0"], ["+="]],
    explanation: "τ es el logaritmo de los odds p/(1−p). Se indexa [y][x] y se acumula con += sobre lₜ₋₁." },
  { id: "P63-z06", lesson: "P6.3", topic: "move_robot()", kind: "Práctica", format: "cloze", source: "Práctica 6.3 (celda 57)",
    prompt: "Completa el movimiento del robot y la nueva medida.",
    code: "u = np.vstack([dx, dy, dtheta])\nrobot_pose = {{0}}(robot_pose, u)\nlaser.{{1}}(robot_pose)\nz = laser.take_observation({{2}})",
    blanks: [["tcomp"], ["set_pose"], ["virtual_map"]],
    explanation: "El incremento es local y se compone con tcomp. Después se mueve el láser y se mide sobre el mapa virtual." },

  { id: "P63-b02", lesson: "P6.3", topic: "Índices", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 32)",
    prompt: "El robot aparece en una celda absurda. ¿Qué línea convierte mal metros en celdas?",
    code: ["robot_cell_indices = [int(robot_pose[0, 0] * resolution), int(robot_pose[1, 0] * resolution)]", "for beam_endpoint in z_endpoints.T:", "    beam_endpoint_cell_indices = [int(beam_endpoint[0] / resolution), int(beam_endpoint[1] / resolution)]"],
    answer: 1, fix: "robot_cell_indices = [int(robot_pose[0, 0] / resolution), int(robot_pose[1, 0] / resolution)]",
    explanation: "Para pasar de metros a celdas se divide por la resolución: 5 m / 0,1 = celda 50, no 0,5." },
  { id: "P63-b03", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 40)",
    prompt: "Las probabilidades no tienen sentido. ¿Qué línea toma un dato equivocado de z?",
    code: ["d_i = z[1, beam_index] / resolution", "rho = np.sqrt((cell[0] - x)**2 + (cell[1] - y)**2)", "f = 1 / np.sqrt(2 * np.pi * sigma**2) * np.exp(-0.5 * (rho - d_i)**2 / sigma**2)"],
    answer: 1, fix: "d_i = z[0, beam_index] / resolution",
    explanation: "La fila 0 de z son las distancias y la fila 1, los ángulos." },
  { id: "P63-b04", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 40)",
    prompt: "Las celdas libres nunca reciben 0,2. ¿Qué línea está mal?",
    code: ["if rho > d_i and f < l_th:", "    p_cell_occupied[beam_index].append(l_th)", "elif rho > d_i and f < 0.5:", "    p_cell_occupied[beam_index].append(0.5)"],
    answer: 1, fix: "if rho < d_i and f < l_th:",
    explanation: "Las celdas libres son las que el haz atraviesa antes del impacto: ρ < d." },
  { id: "P63-b05", lesson: "P6.3", topic: "Índices", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 46)",
    prompt: "El mapa construido sale traspuesto. ¿Qué línea tiene el error?",
    code: ["tau_t = np.log(p_occupied / (1 - p_occupied))", "grid_map.log_odds[traversed_cell[0]][traversed_cell[1]] += tau_t + l_0"],
    answer: 2, fix: "grid_map.log_odds[traversed_cell[1]][traversed_cell[0]] += tau_t + l_0",
    explanation: "La celda es (x, y) y la matriz se indexa [fila][columna] = [y][x]." },
  { id: "P63-b06", lesson: "P6.3", topic: "Log odds", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 46)",
    prompt: "El mapa solo recuerda la última observación. ¿Qué línea falla?",
    code: ["for traversed_cell, p_occupied in zip(cells_to_update[beam_index], p_cells_occupied[beam_index]):", "    tau_t = np.log(p_occupied / (1 - p_occupied))", "    grid_map.log_odds[traversed_cell[1]][traversed_cell[0]] = tau_t + l_0"],
    answer: 3, fix: "    grid_map.log_odds[traversed_cell[1]][traversed_cell[0]] += tau_t + l_0",
    explanation: "lₜ = τₜ + lₜ₋₁ + l₀: hay que acumular con += sobre el valor anterior." },
  { id: "P63-b07", lesson: "P6.3", topic: "Probabilidades", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 52)",
    prompt: "Las paredes salen blancas y el suelo, negro. ¿Qué línea está mal?",
    code: ["def update_probabilities(grid_map):", "    grid_map.probabilities = 1 / (1 + np.exp(grid_map.log_odds))"],
    answer: 2, fix: "    grid_map.probabilities = 1 - 1 / (1 + np.exp(grid_map.log_odds))",
    explanation: "1/(1 + e^l) es la probabilidad de libre. La de ocupado es 1 − 1/(1 + e^l) = e^l/(1 + e^l)." },
  { id: "P63-b08", lesson: "P6.3", topic: "move_robot()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (celda 57)",
    prompt: "Al girar y avanzar, el robot no va en la dirección en la que mira. ¿Qué línea tiene el error?",
    code: ["u = np.vstack([dx, dy, dtheta])", "robot_pose = robot_pose + u", "laser.set_pose(robot_pose)", "z = laser.take_observation(virtual_map)"],
    answer: 2, fix: "robot_pose = tcomp(robot_pose, u)",
    explanation: "u es un incremento en el marco del robot; hay que rotarlo con θ, que es lo que hace tcomp." },
  { id: "P63-b09", lesson: "P6.3", topic: "OccupancyGridMap", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 1)",
    prompt: "Con un mapa de 0,7 m de alto y resolución 0,1 m, la rejilla sale con 6 filas en lugar de 7. ¿Qué línea tiene el error?",
    code: ["self.width = width", "self.height = height", "self.resolution = resolution", "rows, cols = int(height / resolution), int(width / resolution)", "self.map = np.ones((rows, cols))"],
    answer: 4, fix: "rows, cols = int(round(height / resolution)), int(round(width / resolution))",
    explanation: "En coma flotante 0,7/0,1 = 6,999…, e int() trunca a 6. Redondeando antes se obtienen las 7 filas correctas." },
  { id: "P63-b10", lesson: "P6.3", topic: "beams_endpoints()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 2)",
    prompt: "Con el robot mirando a +y, los extremos de los haces salen girados 90°, como si mirara a +x. ¿Qué línea tiene el error?",
    code: ["theta_robot = robot_pose[2, 0]", "x_robot, y_robot = robot_pose[0, 0], robot_pose[1, 0]", "theta_i = beam_angle", "x = x_robot + (beam_distance + adjusted_d) * np.cos(theta_i)", "y = y_robot + (beam_distance + adjusted_d) * np.sin(theta_i)"],
    answer: 3, fix: "theta_i = theta_robot + beam_angle",
    explanation: "El ángulo del haz que da el láser es relativo al robot. En el mundo, la dirección del haz es la orientación del robot más ese ángulo." },
  { id: "P63-b11", lesson: "P6.3", topic: "beams_endpoints()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 2)",
    prompt: "Los extremos de los haces salen reflejados respecto a la diagonal. ¿Qué línea tiene el error?",
    code: ["theta_i = theta_robot + beam_angle", "x = x_robot + (beam_distance + adjusted_d) * np.sin(theta_i)", "y = y_robot + (beam_distance + adjusted_d) * np.cos(theta_i)"],
    answer: 2, fix: "x = x_robot + (beam_distance + adjusted_d) * np.cos(theta_i)  (y con np.sin en la línea 3)",
    explanation: "Pasar de polares a cartesianas es x = d·cos θ, y = d·sin θ. Con seno y coseno cambiados, el punto se refleja respecto a la recta y = x." },
  { id: "P63-b12", lesson: "P6.3", topic: "get_cells_to_update()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 3)",
    prompt: "inverse_beam_sensor_model() falla porque cells_to_update ya no tiene una lista por haz. ¿Qué línea tiene el error?",
    code: ["for beam_endpoint in z_endpoints.T:", "    beam_endpoint_cell_indices = [int(beam_endpoint[0] / resolution), int(beam_endpoint[1] / resolution)]", "    cells_indices = list(ray_tracing(robot_cell_indices[0], robot_cell_indices[1], beam_endpoint_cell_indices[0], beam_endpoint_cell_indices[1]))", "    valid_cells_indices = [(int(x), int(y)) for x, y in cells_indices if 0 <= int(x) < grid_shape[1] and 0 <= int(y) < grid_shape[0]]", "    cells_to_update.extend(valid_cells_indices)"],
    answer: 5, fix: "    cells_to_update.append(valid_cells_indices)",
    explanation: "extend mete las celdas sueltas en una sola lista y se pierde a qué haz pertenece cada una. Con append se guarda una lista por haz, que después se empareja con su distancia z[0, beam_index]." },
  { id: "P63-b13", lesson: "P6.3", topic: "inverse_beam_sensor_model()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 4)",
    prompt: "Casi todas las celdas de cada haz reciben 0,5 («detrás del obstáculo»), aunque estén delante. ¿Qué línea tiene el error?",
    code: ["x = robot_pose[0, 0] / resolution", "y = robot_pose[1, 0] / resolution", "d_i = z[0, beam_index]", "for cell in cells_to_update[beam_index]:", "    rho = np.sqrt((cell[0] - x)**2 + (cell[1] - y)**2)"],
    answer: 3, fix: "d_i = z[0, beam_index] / resolution",
    explanation: "rho está en celdas, así que d_i también tiene que estarlo. En metros, con celdas de 0,1 m, d_i queda 10 veces más corta y casi todas las celdas parecen estar detrás del impacto." },
  { id: "P63-b14", lesson: "P6.3", topic: "update_log_odds()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 5)",
    prompt: "Una celda vista una vez como ocupada (p = 0,8) acaba con log odds −0,223 en lugar de +1,386. ¿Qué línea tiene el error?",
    code: ["p_occupied = p_cells_occupied[beam_index][cell_index]", "tau_t = np.log(p_occupied)", "grid_map.log_odds[traversed_cell[1]][traversed_cell[0]] += tau_t + l_0"],
    answer: 2, fix: "tau_t = np.log(p_occupied / (1 - p_occupied))",
    explanation: "El término del modelo inverso es en log odds, ln(p / (1 − p)): ln(0,8/0,2) = 1,386. ln(0,8) = −0,223 es el logaritmo de la probabilidad, que además es negativo para cualquier p < 1." },
  { id: "P63-b15", lesson: "P6.3", topic: "move_robot()", kind: "Práctica", format: "bug", source: "Práctica 6.3 (Assignment 6)",
    prompt: "La pose del robot avanza bien, pero el mapa se rellena siempre con scans tomados desde la pose inicial. ¿Qué línea falta? (Pulsa la línea antes de la cual debería ir).",
    code: ["global robot_pose", "u = np.vstack([dx, dy, dtheta])", "robot_pose = tcomp(robot_pose, u)", "z = laser.take_observation(virtual_map)", "process_new_observation(grid_map, robot_pose, z)"],
    answer: 4, fix: "laser.set_pose(robot_pose)   (antes de take_observation)",
    explanation: "El láser guarda su propia pose. Si no se actualiza con set_pose(), sigue midiendo desde la anterior aunque robot_pose haya cambiado." },

  // Elegir la opción que rellena el hueco (formato "pick": el hueco es {{0}})
  { id: "P63-p01", lesson: "P6.3", topic: "Extremos de los haces", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 24)",
    prompt: "¿Qué va en el hueco para calcular la dirección del haz en el marco del mundo?",
    code: "theta_i = {{0}} + beam_angle\nx = x_robot + (beam_distance + adjusted_d) * np.cos(theta_i)\ny = y_robot + (beam_distance + adjusted_d) * np.sin(theta_i)",
    options: ["`0`", "`theta_robot`", "`np.pi / 2`", "`beam_distance`"],
    answer: 1,
    explanation: "beam_angle es el ángulo del haz relativo al robot. Para tenerlo en el mundo hay que sumarle la orientación del robot, igual que θ + α en m = x ⊕ z." },
  { id: "P63-p02", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 40)",
    prompt: "¿Qué comparación va en el hueco para detectar las celdas libres?",
    code: "if rho {{0}} d_i and f < l_th:\n    p_cell_occupied[beam_index].append(l_th)\nelif rho > d_i and f < 0.5:\n    p_cell_occupied[beam_index].append(0.5)",
    options: ["`<`", "`>`", "`==`", "`>=`"],
    answer: 0,
    explanation: "Las celdas libres son las que el haz atraviesa antes del impacto: su distancia al robot ρ es menor que la medida d. Las de detrás (ρ > d) reciben 0,5." },
  { id: "P63-p03", lesson: "P6.3", topic: "Modelo inverso", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 40)",
    prompt: "¿Qué probabilidad se asigna en el hueco a las celdas que quedan detrás del impacto?",
    code: "if rho < d_i and f < l_th:\n    p_cell_occupied[beam_index].append(l_th)\nelif rho > d_i and f < 0.5:\n    p_cell_occupied[beam_index].append({{0}})\nelse:\n    p_cell_occupied[beam_index].append(min(f, 0.8))",
    options: ["`l_th`", "`f`", "`0.5`", "`0.0`"],
    answer: 2,
    explanation: "El haz no llega detrás del obstáculo, así que no aporta información: P = 0,5, que en log odds suma τ = 0 y deja la celda como estaba." },
  { id: "P63-p04", lesson: "P6.3", topic: "Log odds", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 46)",
    prompt: "¿Qué va en el hueco para calcular el término del prior?",
    code: "p_occupied = 0.5\np_free = 1 - p_occupied\nl_0 = -np.log({{0}})",
    options: ["`p_free / p_occupied`", "`p_occupied`", "`1 - p_occupied`", "`p_occupied / p_free`"],
    answer: 3,
    explanation: "l₀ = −ln(P(m)/(1 − P(m))): el notebook mete el signo menos dentro de l₀ y por eso después lo suma. Con prior 0,5, ln(1) = 0." },
  { id: "P63-p05", lesson: "P6.3", topic: "Probabilidades", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 52)",
    prompt: "¿Qué función de NumPy va en el hueco para pasar de log odds a probabilidad?",
    code: "grid_map.probabilities = 1 - 1 / (1 + np.{{0}}(grid_map.log_odds))",
    options: ["`log`", "`exp`", "`sqrt`", "`tanh`"],
    answer: 1,
    explanation: "Despejando P de l = ln(P/(1 − P)) sale P = 1 − 1/(1 + e^l). np.exp se aplica a toda la matriz de una vez." },
  { id: "P63-p06", lesson: "P6.3", topic: "Pipeline", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 57)",
    prompt: "¿Qué función va en el hueco de process_new_observation()?",
    code: "z_endpoints = beams_endpoints(robot_pose, z, grid_map)\ncells_to_update = get_cells_to_update(robot_pose, z_endpoints, grid_map.resolution, grid_map.map.shape)\np_cells_occupied = {{0}}(robot_pose, z, cells_to_update, grid_map.resolution)\nupdate_log_odds(grid_map, cells_to_update, p_cells_occupied, l_0)\nupdate_probabilities(grid_map)",
    options: ["`inverse_beam_sensor_model`", "`ray_tracing`", "`update_probabilities`", "`take_observation`"],
    answer: 0,
    explanation: "El orden es extremos → celdas (Bresenham) → modelo inverso → log odds → probabilidades. Lo que se guarda en p_cells_occupied es P(mᵢ | zₜ, xₜ) para cada celda de cada haz, que es justo lo que da el modelo inverso." },
  { id: "P63-p07", lesson: "P6.3", topic: "Umbrales", kind: "Práctica", format: "pick", source: "Práctica 6.3 (celda 63)",
    prompt: "Al umbralizar el mapa final (libre = 0, ocupado = 1, desconocido = 0,5), ¿qué va en el hueco?",
    code: "grid_map.map = np.full_like(grid_map.probabilities, 0.5)\ngrid_map.map[grid_map.probabilities < lower_threshold] = {{0}}\ngrid_map.map[grid_map.probabilities > upper_threshold] = 1",
    options: ["`1`", "`0.5`", "`0`", "`lower_threshold`"],
    answer: 2,
    explanation: "Las celdas con probabilidad de ocupación por debajo del umbral inferior (0,3) se consideran libres: 0. Las de encima del superior (0,7), ocupadas: 1. El resto se queda en 0,5, desconocido." },
  // ───────────── P7.3 · Pose Graph SLAM ─────────────
  { id: "P73-c01", lesson: "P7.3", topic: "Cierres de bucle", kind: "Práctica", format: "single", source: "Práctica 7.3",
    prompt: "En el notebook 7.3, ¿por qué con solo factores de odometría la optimización no corrige nada?",
    options: ["Porque el solver no admite factores de odometría", "Porque hay tantas ecuaciones como incógnitas y la solución exacta es la propia trayectoria de la odometría", "Porque la odometría no tiene covarianza", "Porque el primer nodo está fijo"],
    answer: 1,
    explanation: "Cada pose nueva solo tiene una ecuación, la de su odometría, y la odometría encadenada la cumple exactamente (error 0). Los cierres de bucle añaden ecuaciones que contradicen la deriva: el sistema pasa a ser sobredeterminado y la solución de mínimos cuadrados reparte la inconsistencia." },
  { id: "P73-c02", lesson: "P7.3", topic: "Cierres de bucle", kind: "Práctica", format: "single", source: "Práctica 7.3 (celda 3)",
    prompt: "Según el notebook, ¿cuántos landmarks puntuales (con distancia y marcación) hay que re-observar como mínimo para obtener un cierre de bucle?",
    options: ["Uno", "Dos: uno solo da 2 ecuaciones y la pose relativa tiene 3 incógnitas (Δx, Δy, Δθ)", "Tres, como en la trilateración", "Ninguno: basta con la odometría"],
    answer: 1,
    explanation: "Con un landmark, el robot podría estar en cualquier punto de un círculo a su alrededor, girado para verlo igual. Un marcador con orientación propia (un ArUco) sí basta, porque aporta también el ángulo." },
  { id: "P73-c03", lesson: "P7.3", topic: "Mínimos cuadrados", kind: "Práctica", format: "single", source: "Práctica 7.3 (celda 14)",
    prompt: "En el Assignment 2 la varianza de cada lectura es σᵢ² = e^(zᵢ). ¿Por qué la estimación ponderada (3,01) es menor que la normal (3,24)?",
    options: ["Porque las lecturas cortas tienen menos varianza, pesan más y acercan la estimación a ellas", "Porque la ponderación siempre reduce el valor estimado", "Porque Ω = Σ, y las lecturas largas pesan más", "Porque se descartan las lecturas mayores de 3 m"],
    answer: 0,
    explanation: "El peso es 1/σᵢ² = e^(−zᵢ): la lectura de 2,5 m pesa un 37 % y la de 3,7 m, un 11 %. La media ponderada se acerca a 2,5 y 2,9." },
  { id: "P73-c04", lesson: "P7.3", topic: "Factor", kind: "Práctica", format: "single", source: "Práctica 7.3 (celda 25)",
    prompt: "`inv_tcomp(a, b)` devuelve la pose `b` vista desde `a`. ¿Cómo se calcula la predicción x_j ⊖ x_i en `Factor.evaluate_error()`?",
    options: ["`inv_tcomp(pose2, pose1)`", "`pose2 - pose1`", "`inv_tcomp(pose1, pose2)`", "`tcomp(pose1, pose2)`"],
    answer: 2,
    explanation: "x_j ⊖ x_i es x_j vista desde x_i: inv_tcomp(pose1, pose2). Restar las poses no sirve en 2D (no gira con θᵢ ni normaliza el ángulo), y tcomp compone en vez de descomponer." },
  { id: "P73-c05", lesson: "P7.3", topic: "Solver", kind: "Práctica", format: "single", source: "Práctica 7.3 (celdas 22 y 30)",
    prompt: "¿Cómo impide el notebook que el solver mueva el primer nodo x₀?",
    options: ["Quitándolo de la lista de nodos", "Dándole una covarianza muy grande", "Con `is_fixed=True`: `get_solver_bounds()` pone como límite inferior y superior de sus tres variables su propio valor", "Sumándole un factor de cierre de bucle consigo mismo"],
    answer: 2,
    explanation: "Los bounds de scipy.optimize.minimize igualan el mínimo y el máximo de x₀, y₀ y θ₀ a su valor. Hace falta porque todos los factores son relativos: sin una referencia fija, el grafo entero podría moverse sin cambiar el error." },
  { id: "P73-c06", lesson: "P7.3", topic: "Robot", kind: "Práctica", format: "single", source: "Práctica 7.3 (celda 49)",
    prompt: "En `move_and_observe()`, ¿qué se compone con la pose real y qué con la estimada?",
    options: ["Las dos con el movimiento exacto", "La real con la lectura ruidosa de odometría y la estimada con el movimiento exacto", "La real con el movimiento exacto y la estimada con la lectura ruidosa de odometría", "Las dos con la lectura ruidosa"],
    answer: 2,
    explanation: "Se simula una teleoperación: el robot sigue de verdad el camino ordenado, pero su odometría solo ve una lectura con ruido, y esa es la que acumula deriva y la que va al grafo." },
  { id: "P73-c07", lesson: "P7.3", topic: "Resultados", kind: "Práctica", format: "single", source: "Práctica 7.3 (celda 51)",
    prompt: "Al ejecutar la optimización, el error total empieza en unos 7518 y acaba en 13,8. ¿Por qué el error inicial es tan grande?",
    options: ["Porque la odometría está mal programada", "Porque los cierres de bucle tienen covarianza muy pequeña (mucha información) y la odometría acumulada los incumple con creces", "Porque el primer nodo no está fijo", "Porque se usa el método Powell"],
    answer: 1,
    explanation: "Con covarianza diag(0,005, 0,005, 0,002), Ω vale 200–500: un residuo de unos pocos decímetros ya da un error de cientos. La solución reparte la discrepancia entre los tramos de odometría, que pesan menos." },

  { id: "P73-z01", lesson: "P7.3", topic: "Mínimos cuadrados", kind: "Práctica", format: "cloze", source: "Práctica 7.3 (celda 14)",
    prompt: "Completa los mínimos cuadrados ponderados.",
    code: "Omega = np.linalg.{{0}}(Sigma)\nx_w = np.linalg.inv(H.T @ {{1}} @ H) @ H.{{2}} @ Omega @ z",
    blanks: [["inv"], ["Omega"], ["T"]],
    explanation: "x̂ = (HᵀΩH)⁻¹HᵀΩz, con Ω = Σ⁻¹. Ω aparece dos veces." },
  { id: "P73-z02", lesson: "P7.3", topic: "Grafo", kind: "Práctica", format: "cloze", source: "Práctica 7.3 (celda 32)",
    prompt: "Completa add_odom_factor().",
    code: "node_count = len(graph.nodes)\nmost_recent_node_ind = node_count-1\ngraph.nodes.append({{0}}(new_pose))\ngraph.factors.append(Factor({{1}}, {{2}}, odometry_transform, odom_covariance))",
    blanks: [["Node"], ["most_recent_node_ind", "node_count-1", "node_count - 1"], ["node_count"]],
    explanation: "El nodo nuevo ocupa el índice node_count (el tamaño de la lista antes de añadirlo). El factor va del nodo anterior al nuevo." },
  { id: "P73-z03", lesson: "P7.3", topic: "Error total", kind: "Práctica", format: "cloze", source: "Práctica 7.3 (celda 37)",
    prompt: "Completa el cálculo del error total del grafo.",
    code: "for factor in graph.factors:\n    pose1 = np.vstack(flattened_poses[factor.node1_ind*{{0}} : factor.node1_ind*3+3])\n    pose2 = np.vstack(flattened_poses[factor.node2_ind*3 : factor.node2_ind*3+3])\n    total += factor.{{1}}(pose1, pose2)",
    blanks: [["3"], ["evaluate_error"]],
    explanation: "Cada pose ocupa 3 posiciones del vector aplanado, así que el nodo k empieza en 3k. El total es la suma de los errores de los factores." },

  { id: "P73-p01", lesson: "P7.3", topic: "Mínimos cuadrados", kind: "Práctica", format: "pick", source: "Práctica 7.3 (celda 10)",
    prompt: "¿Qué va en el hueco para calcular la estimación por mínimos cuadrados?",
    code: "x = np.linalg.inv({{0}}) @ H.T @ z",
    options: ["`H @ H.T`", "`H.T @ H`", "`H`", "`H.T @ z`"],
    answer: 1,
    explanation: "Se invierte HᵀH, que es de incógnitas × incógnitas (aquí 1×1). H no es cuadrada (5×1) y H·Hᵀ es de 5×5 y no invertible." },
  { id: "P73-p02", lesson: "P7.3", topic: "Factor", kind: "Práctica", format: "pick", source: "Práctica 7.3 (celda 25)",
    prompt: "¿Qué va en el hueco para guardar el peso del factor?",
    code: "def __init__(self, node1_ind, node2_ind, measurement, covariance):\n    self.node1_ind = node1_ind\n    self.node2_ind = node2_ind\n    self.measurement = measurement\n    self.information = {{0}}",
    options: ["`covariance`", "`np.linalg.inv(covariance)`", "`np.sqrt(covariance)`", "`covariance.T`"],
    answer: 1,
    explanation: "El peso es la matriz de información Ω = Σ⁻¹. Con la covarianza, las medidas peores pesarían más." },
  { id: "P73-p03", lesson: "P7.3", topic: "Factor", kind: "Práctica", format: "pick", source: "Práctica 7.3 (celda 25)",
    prompt: "¿Qué va en el hueco para devolver el error del factor como un número?",
    code: "predicted = inv_tcomp(pose1, pose2)\nresidual = inv_tcomp(predicted, self.measurement)\nerror = {{0}}",
    options: ["`(residual.T @ self.information @ residual).item()`", "`residual @ self.information @ residual.T`", "`np.sum(residual)`", "`(self.information @ residual).item()`"],
    answer: 0,
    explanation: "e = rᵀΩr: con r de 3×1, rᵀΩr es 1×1 y .item() lo convierte en número. r·Ω·rᵀ ni siquiera tiene dimensiones compatibles (3×1 por 3×3)." },
  { id: "P73-p04", lesson: "P7.3", topic: "Robot", kind: "Práctica", format: "pick", source: "Práctica 7.3 (celda 49)",
    prompt: "¿Qué se pasa en el hueco como medida del factor de odometría?",
    code: "odom = np.vstack(stats.multivariate_normal(movement.flatten(), odom_cov).rvs())\nself.true_pose = tcomp(self.true_pose, movement)\nself.estimated_pose = tcomp(self.estimated_pose, odom)\nadd_odom_factor(self.factor_graph, self.estimated_pose, {{0}}, odom_cov)",
    options: ["`movement`", "`odom`", "`self.true_pose`", "`self.estimated_pose`"],
    answer: 1,
    explanation: "Al grafo va lo que mide el robot: la lectura ruidosa de odometría. El movimiento exacto no lo conoce, y con él no habría deriva que corregir." },

  { id: "P73-b01", lesson: "P7.3", topic: "Mínimos cuadrados", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 14)",
    prompt: "La estimación ponderada sale más lejos de las lecturas fiables que la normal. ¿Qué línea tiene el error?",
    code: ["Sigma = np.eye(5)*np.exp(z)", "Omega = Sigma", "x_w = np.linalg.inv(H.T @ Omega @ H) @ H.T @ Omega @ z"],
    answer: 2, fix: "Omega = np.linalg.inv(Sigma)",
    explanation: "El peso es la inversa de la covarianza. Usando Σ, las lecturas con más varianza (las largas) pesan más, justo al revés." },
  { id: "P73-b02", lesson: "P7.3", topic: "Factor", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 25)",
    prompt: "Con poses giradas, el error de los factores no tiene sentido. ¿Qué línea está mal?",
    code: ["self.information = np.linalg.inv(covariance)", "predicted = pose2 - pose1", "residual = inv_tcomp(predicted, self.measurement)", "error = (residual.T @ self.information @ residual).item()"],
    answer: 2, fix: "predicted = inv_tcomp(pose1, pose2)",
    explanation: "La pose relativa x_j ⊖ x_i hay que expresarla en el marco de x_i (girando con θᵢ) y normalizar el ángulo. La resta solo funciona si θᵢ = 0." },
  { id: "P73-b03", lesson: "P7.3", topic: "Factor", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 37)",
    prompt: "`evaluate_total_error()` falla con un error de tipo al sumar. ¿Qué línea del factor tiene el error?",
    code: ["predicted = inv_tcomp(pose1, pose2)", "residual = inv_tcomp(predicted, self.measurement)", "error = residual.T @ self.information @ residual", "return error"],
    answer: 3, fix: "error = (residual.T @ self.information @ residual).item()",
    explanation: "rᵀΩr es un array 1×1. Hay que convertirlo en un número con .item() (o [0, 0]) para que el total sea un escalar que el solver pueda minimizar." },
  { id: "P73-b04", lesson: "P7.3", topic: "Grafo", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 32)",
    prompt: "La prueba imprime «Pose 0 -> Pose 0», «Pose 1 -> Pose 1»… ¿Qué línea tiene el error?",
    code: ["node_count = len(graph.nodes)", "most_recent_node_ind = node_count-1", "graph.nodes.append(Node(new_pose))", "graph.factors.append(Factor(most_recent_node_ind, most_recent_node_ind, odometry_transform, odom_covariance))"],
    answer: 4, fix: "graph.factors.append(Factor(most_recent_node_ind, node_count, odometry_transform, odom_covariance))",
    explanation: "El factor de odometría une el nodo anterior (node_count − 1) con el nuevo, que ocupa el índice node_count." },
  { id: "P73-b05", lesson: "P7.3", topic: "Error total", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 37)",
    prompt: "El solver termina enseguida y no mueve ninguna pose. ¿Qué línea tiene el error?",
    code: ["for factor in graph.factors:", "    pose1 = graph.nodes[factor.node1_ind].pose", "    pose2 = graph.nodes[factor.node2_ind].pose", "    total += factor.evaluate_error(pose1, pose2)"],
    answer: 2, fix: "    pose1 = np.vstack(flattened_poses[factor.node1_ind*3 : factor.node1_ind*3+3])  (y lo mismo con pose2)",
    explanation: "Las poses tienen que salir del vector que propone el solver. Con las de los nodos, el error no cambia al probar soluciones distintas y el solver cree que ya está en el mínimo. (Las líneas 2 y 3 tienen el mismo fallo; se marca la primera.)" },
  { id: "P73-b06", lesson: "P7.3", topic: "Robot", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 49)",
    prompt: "La trayectoria de la odometría coincide exactamente con la real y la optimización no tiene nada que corregir. ¿Qué línea tiene el error?",
    code: ["odom = np.vstack(stats.multivariate_normal(movement.flatten(), odom_cov).rvs())", "self.true_pose = tcomp(self.true_pose, movement)", "self.estimated_pose = tcomp(self.estimated_pose, movement)", "add_odom_factor(self.factor_graph, self.estimated_pose, odom, odom_cov)"],
    answer: 3, fix: "self.estimated_pose = tcomp(self.estimated_pose, odom)",
    explanation: "La pose estimada se tiene que mover con la lectura ruidosa de odometría, que es la que acumula deriva. Con el movimiento exacto coincide con la real." },
  { id: "P73-b07", lesson: "P7.3", topic: "Robot", kind: "Práctica", format: "bug", source: "Práctica 7.3 (celda 49)",
    prompt: "`multivariate_normal` lanza un error de dimensiones al simular la odometría. ¿Qué línea tiene el error?",
    code: ["odom = np.vstack(stats.multivariate_normal(movement, odom_cov).rvs())", "self.true_pose = tcomp(self.true_pose, movement)", "self.estimated_pose = tcomp(self.estimated_pose, odom)"],
    answer: 1, fix: "odom = np.vstack(stats.multivariate_normal(movement.flatten(), odom_cov).rvs())",
    explanation: "movement es un vector columna 3×1, y multivariate_normal espera la media como vector 1D de 3 elementos. Después np.vstack devuelve la muestra a 3×1." },
];

const lessonNames = { L6: "L6 · Mapping", L7: "L7 · SLAM", L8: "L8 · Motion planning", "P6.3": "Práctica 6.3 · Rejilla de ocupación", "P7.3": "Práctica 7.3 · Pose Graph SLAM" };
const lessonOrder = ["L6", "L7", "L8", "P6.3", "P7.3"];
const formatNames = { single: "Test", multi: "Test múltiple", numeric: "Cálculo", cloze: "Rellenar código", pick: "Elegir el hueco", bug: "Encontrar el error" };

// ───────────── Corrección (funciones puras, probadas con Node) ─────────────
function parseNumber(text) {
  const clean = String(text ?? "").trim().replace(/[−–]/g, "-").replace(/\s+/g, "").replace(",", ".");
  const match = clean.match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i);
  return match ? Number(match[0]) : NaN;
}

function numericTolerance(q) {
  if (typeof q.tol === "number") return q.tol;
  return Math.abs(q.answer) * (typeof q.tolRel === "number" ? q.tolRel : 0.01);
}

function checkNumeric(q, text) {
  const value = parseNumber(text);
  return Number.isFinite(value) && Math.abs(value - q.answer) <= numericTolerance(q) + 1e-12;
}

const normalizeCode = (text) => String(text ?? "").replace(/\s+/g, "").replace(/"/g, "'");

function checkCloze(q, values) {
  return q.blanks.map((accepted, i) => accepted.some((option) => normalizeCode(option) === normalizeCode(values[i])));
}

function checkChoice(q, selected) {
  const answer = Array.isArray(q.answer) ? q.answer : [q.answer];
  return selected.length === answer.length && selected.every((index) => answer.includes(index));
}

function checkBug(q, line) {
  return line === q.answer;
}

function grade(q, response) {
  switch (q.format) {
    case "numeric": return checkNumeric(q, response.value);
    case "cloze": return checkCloze(q, response.values).every(Boolean);
    case "bug": return checkBug(q, response.line);
    default: return checkChoice(q, response.selected);
  }
}

if (typeof document === "undefined") {
  module.exports = { questions, parseNumber, checkNumeric, checkCloze, checkChoice, checkBug, grade, normalizeCode };
} else {
  initQuiz();
}

// ───────────── Interfaz ─────────────
function initQuiz() {
  const storageKey = "robotica-practica-parcial3-v1";
  let progress = {};
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    progress = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch { progress = {}; }
  let session = [];
  let sessionTag = null;
  let responses = {};
  let current = 0;

  const $ = (selector) => document.querySelector(selector);
  const filters = { lesson: $("#lesson-filter"), kind: $("#kind-filter"), source: $("#source-filter"), mode: $("#mode-filter") };
  const query = new URLSearchParams(window.location.search);
  if (query.get("kind") === "wuolah") query.set("source", "past");  // Enlaces antiguos: el filtro de Wuolah estaba en «Tipo»
  for (const name of ["lesson", "kind", "source"]) {
    const value = query.get(name);
    if (value && [...filters[name].options].some((option) => option.value === value)) filters[name].value = value;
  }
  const shuffle = (items) => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  const addText = (tag, text, className) => {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  // Texto con fórmulas: `código`, $$fórmula en su propia línea$$, x_t / x_{t−1} como subíndice y e^(−λz) como superíndice.
  const subSup = /(?<![\p{L}\p{N}_.\/])(\p{L}\p{M}*)_(\{[^}]+\}|[a-z0-9]+|[A-Z]+|[Ͱ-Ͽ])|\^(\([^)]+\)|[A-Za-z0-9Ͱ-Ͽ−-]+)/gu;
  const appendMath = (parent, text) => {
    let last = 0;
    for (const match of text.matchAll(subSup)) {
      parent.append(text.slice(last, match.index));
      if (match[1]) {
        const sub = document.createElement("sub");
        sub.textContent = match[2].replace(/^\{|\}$/g, "");
        parent.append(match[1], sub);
      } else {
        const sup = document.createElement("sup");
        sup.textContent = match[3].replace(/^\(|\)$/g, "");
        parent.append(sup);
      }
      last = match.index + match[0].length;
    }
    parent.append(text.slice(last));
  };
  const appendInline = (parent, text) => {
    String(text).split("`").forEach((part, index) => {
      if (index % 2) parent.append(addText("code", part, "inline-code"));
      else appendMath(parent, part);
    });
  };
  const fillRich = (element, text) => {
    element.replaceChildren();
    String(text ?? "").split("$$").forEach((part, index) => {
      if (index % 2) {
        const block = document.createElement("span");
        block.className = "math-display";
        part.trim().split("\n").forEach((line, row) => {
          if (row) block.append(document.createElement("br"));
          appendInline(block, line.trim());
        });
        element.append(block);
      } else if (part) appendInline(element, index ? part.replace(/^\s+/, "") : part.replace(/\s+$/, ""));
    });
    return element;
  };
  const addRich = (tag, text, className) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    return fillRich(element, text);
  };
  const answerList = (q) => (Array.isArray(q.answer) ? q.answer : [q.answer]);
  const formatNumber = (value) => String(value).replace(".", ",");

  function updateStats() {
    const seen = questions.filter((q) => progress[q.id]?.tries).length;
    const mastered = questions.filter((q) => progress[q.id]?.lastCorrect).length;
    $("#bank-size").textContent = String(questions.length);
    $("#done-count").textContent = `${seen} / ${questions.length}`;
    $("#mastered-count").textContent = `${mastered} / ${questions.length}`;
    $("#progress-fill").style.width = `${(mastered / questions.length) * 100}%`;
    for (const lesson of lessonOrder) {
      const el = $(`#count-${lesson.replace(".", "-")}`);
      if (!el) continue;
      const items = questions.filter((q) => q.lesson === lesson);
      el.textContent = `${items.filter((q) => progress[q.id]?.lastCorrect).length}/${items.length} dominadas`;
    }
    updateAvailable();
  }

  function availableQuestions() {
    return questions.filter((q) => {
      if (filters.lesson.value !== "all" && q.lesson !== filters.lesson.value) return false;
      const kind = filters.kind.value;
      if (kind === "Teoría" && q.kind !== "Teoría") return false;
      if (kind === "Práctica" && q.kind !== "Práctica") return false;
      if (kind === "calc" && q.format !== "numeric") return false;
      if (kind === "code" && q.format !== "cloze" && q.format !== "pick" && q.format !== "bug") return false;
      if (kind === "concept" && q.format !== "single" && q.format !== "multi") return false;
      if (filters.source.value === "past" && !q.wuolah) return false;
      if (filters.source.value === "new" && q.wuolah) return false;
      if (filters.mode.value === "wrong" && (!progress[q.id]?.tries || progress[q.id]?.lastCorrect)) return false;
      if (filters.mode.value === "unseen" && progress[q.id]?.tries) return false;
      return true;
    });
  }

  function updateAvailable() {
    $("#available").textContent = `${availableQuestions().length} preguntas disponibles con estos filtros`;
  }

  function buildSession() {
    const pool = availableQuestions();
    if (!pool.length) {
      $("#filter-error").textContent = "No hay preguntas con esos filtros. Prueba a cambiar la lección, el tipo o el modo.";
      return;
    }
    $("#filter-error").textContent = "";
    sessionTag = null;
    if ($("#session-size").value === "all" || pool.length <= 20) {
      session = shuffle(pool);
    } else {
      // Simulacro: 12 de teoría (conceptos) y 8 de prácticas, completando con lo que haya.
      const taken = new Set([
        ...shuffle(pool.filter((q) => q.kind === "Teoría")).slice(0, 12),
        ...shuffle(pool.filter((q) => q.kind === "Práctica")).slice(0, 8),
      ]);
      session = shuffle([...taken, ...shuffle(pool.filter((q) => !taken.has(q))).slice(0, Math.max(0, 20 - taken.size))]);
    }
    responses = {};
    current = 0;
    $("#quiz").hidden = false;
    $("#result").hidden = true;
    showQuestion();
    $("#quiz").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  window.RoboTest = {
    questions,
    getProgress: () => progress,
    start(list, tag) {
      if (!Array.isArray(list) || !list.length) return;
      session = [...list];
      sessionTag = tag ?? null;
      responses = {};
      current = 0;
      $("#filter-error").textContent = "";
      $("#quiz").hidden = false;
      $("#result").hidden = true;
      showQuestion();
      $("#quiz").scrollIntoView({ behavior: "smooth", block: "start" });
    },
  };

  function renderChoice(q, saved, container) {
    const answer = answerList(q);
    q.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "option";
      const input = document.createElement("input");
      input.type = answer.length > 1 ? "checkbox" : "radio";
      input.name = "choice";
      input.value = String(index);
      input.checked = !!saved?.selected.includes(index);
      input.disabled = !!saved;
      label.append(input, addText("span", `${String.fromCharCode(65 + index)}.`, "option-letter"), addRich("span", option));
      if (saved) {
        if (answer.includes(index)) label.classList.add("correct-option");
        else if (saved.selected.includes(index)) label.classList.add("wrong-option");
      }
      container.append(label);
    });
  }

  function renderNumeric(q, saved, container) {
    const wrap = document.createElement("div");
    wrap.className = "numeric-wrap";
    const input = document.createElement("input");
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.id = "numeric-answer";
    input.className = "numeric-input";
    input.placeholder = "Tu resultado";
    input.setAttribute("aria-label", "Resultado numérico");
    if (saved) {
      input.value = saved.value;
      input.disabled = true;
      input.classList.add(saved.correct ? "is-right" : "is-wrong");
    }
    input.addEventListener("keydown", (event) => { if (event.key === "Enter") checkAnswer(); });
    wrap.append(input);
    if (q.unit) wrap.append(addText("span", q.unit, "unit"));
    container.append(wrap);
  }

  function renderCloze(q, saved, container) {
    const pre = document.createElement("pre");
    pre.className = "code-block cloze";
    const results = saved ? checkCloze(q, saved.values) : [];
    q.code.split(/(\{\{\d+\}\})/).forEach((part) => {
      const blank = part.match(/^\{\{(\d+)\}\}$/);
      if (!blank) { pre.append(document.createTextNode(part)); return; }
      const i = Number(blank[1]);
      const input = document.createElement("input");
      input.type = "text";
      input.className = "cloze-input";
      input.dataset.blank = String(i);
      input.autocomplete = "off";
      input.spellcheck = false;
      input.setAttribute("autocapitalize", "off");
      input.setAttribute("aria-label", `Hueco ${i + 1}`);
      input.style.width = `${Math.max(4, ...q.blanks[i].map((option) => option.length)) + 2}ch`;
      if (saved) {
        input.value = saved.values[i] ?? "";
        input.disabled = true;
        input.classList.add(results[i] ? "is-right" : "is-wrong");
      }
      pre.append(input);
    });
    container.append(pre);
  }

  function renderBug(q, saved, container) {
    const list = document.createElement("ol");
    list.className = "code-block bug-lines";
    q.code.forEach((line, index) => {
      const number = index + 1;
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "bug-line";
      button.dataset.line = String(number);
      button.append(addText("span", String(number), "line-number"), addText("code", line || " "));
      button.setAttribute("aria-pressed", String(saved?.line === number));
      if (saved) {
        button.disabled = true;
        if (number === q.answer) button.classList.add("correct-line");
        else if (number === saved.line) button.classList.add("wrong-line");
      } else {
        button.addEventListener("click", () => {
          list.querySelectorAll(".bug-line").forEach((other) => other.setAttribute("aria-pressed", "false"));
          button.setAttribute("aria-pressed", "true");
          $("#choice-error").textContent = "";
        });
      }
      item.append(button);
      list.append(item);
    });
    container.append(list);
  }

  function renderPickCode(q, saved, container) {
    // El hueco {{0}} se marca; al corregir se rellena con la opción correcta.
    const pre = document.createElement("pre");
    pre.className = "code-block pick-code";
    q.code.split(/(\{\{0\}\})/).forEach((part) => {
      if (part !== "{{0}}") { pre.append(document.createTextNode(part)); return; }
      const blank = document.createElement("span");
      blank.className = saved ? "pick-blank is-filled" : "pick-blank";
      blank.textContent = saved ? q.options[q.answer].replace(/`/g, "") : "____";
      pre.append(blank);
    });
    container.append(pre);
    const list = document.createElement("div");
    list.className = "pick-options";
    container.append(list);
    return list;
  }

  function hintFor(q) {
    switch (q.format) {
      case "numeric": return `Escribe el resultado (coma o punto decimal)${q.unit ? ` en ${q.unit}` : ""}. Se acepta ±${formatNumber(numericTolerance(q))}.`;
      case "cloze": return "Rellena los huecos con el código que falta. Los espacios no cuentan.";
      case "bug": return "Pulsa la línea que contiene el error.";
      case "pick": return "Elige la opción que completa el hueco del código.";
      case "multi": return "Marca todas las respuestas correctas.";
      default: return "Elige una respuesta.";
    }
  }

  function correctAnswerText(q) {
    switch (q.format) {
      case "numeric": return `Respuesta correcta: ${formatNumber(q.answer)}${q.unit ? ` ${q.unit}` : ""}.`;
      case "cloze": return `Huecos: ${q.blanks.map((accepted, i) => `(${i + 1}) ${accepted[0]}`).join(" · ")}`;
      case "bug": return `El error está en la línea ${q.answer}.`;
      default: return `Respuesta correcta: ${answerList(q).map((i) => String.fromCharCode(65 + i)).join(", ")}.`;
    }
  }

  function showQuestion() {
    if (current >= session.length) {
      showResult();
      return;
    }
    const q = session[current];
    const saved = responses[q.id];
    $("#choice-error").textContent = "";
    $("#question-number").textContent = `Pregunta ${current + 1} de ${session.length}`;
    $("#quiz-progress").style.width = `${((current + 1) / session.length) * 100}%`;
    const wuolahNote = q.wuolah && !q.source.startsWith("Wuolah") ? ` · También en Wuolah (${q.wuolah})` : "";
    $("#question-meta").textContent = `${lessonNames[q.lesson]} · ${q.topic} · ${formatNames[q.format]} · ${q.source}${wuolahNote}`;
    fillRich($("#question-title"), q.prompt);
    $("#answer-hint").textContent = hintFor(q);
    const options = $("#options");
    options.replaceChildren();
    options.className = `options format-${q.format}`;
    if (q.format === "numeric") renderNumeric(q, saved, options);
    else if (q.format === "cloze") renderCloze(q, saved, options);
    else if (q.format === "bug") renderBug(q, saved, options);
    else if (q.format === "pick") renderChoice(q, saved, renderPickCode(q, saved, options));
    else renderChoice(q, saved, options);

    const feedback = $("#feedback");
    feedback.hidden = !saved;
    feedback.replaceChildren();
    if (saved) {
      feedback.className = saved.correct ? "feedback is-correct" : "feedback is-wrong";
      feedback.append(addText("h3", saved.correct ? "Correcto. Así se razona:" : "Todavía no. Vamos paso a paso:"));
      if (!saved.correct) feedback.append(addText("p", correctAnswerText(q), "right-answer"));
      if (q.format === "bug") {
        feedback.append(addText("p", "Línea corregida:", "fix-label"));
        feedback.append(addText("pre", q.fix, "code-block fix-block"));
      }
      feedback.append(addRich("p", q.explanation, "explanation"));
    }
    $("#check-button").hidden = !!saved;
    $("#next-button").hidden = !saved;
    $("#next-button").textContent = current === session.length - 1 ? "Ver resultados" : "Siguiente →";
    $("#prev-button").disabled = current === 0;
    $("#score-line").textContent = `${Object.keys(responses).length}/${session.length} respondidas · ${Object.values(responses).filter((r) => r.correct).length} correctas`;
    if (!saved) {
      const first = options.querySelector("input:not([type=radio]):not([type=checkbox])");
      if (first && window.matchMedia("(pointer: fine)").matches) first.focus({ preventScroll: true });
    }
  }

  function readResponse(q) {
    if (q.format === "numeric") {
      const value = $("#numeric-answer").value;
      if (!value.trim()) return { error: "Escribe un número antes de corregir." };
      if (!Number.isFinite(parseNumber(value))) return { error: "No reconozco ese número. Usa dígitos y coma o punto decimal (p. ej. 2,45)." };
      return { value };
    }
    if (q.format === "cloze") {
      const values = [...document.querySelectorAll("#options .cloze-input")]
        .sort((a, b) => Number(a.dataset.blank) - Number(b.dataset.blank))
        .map((input) => input.value);
      if (values.some((value) => !value.trim())) return { error: "Rellena todos los huecos antes de corregir." };
      return { values };
    }
    if (q.format === "bug") {
      const chosen = document.querySelector("#options .bug-line[aria-pressed=true]");
      if (!chosen) return { error: "Pulsa una línea antes de corregir." };
      return { line: Number(chosen.dataset.line) };
    }
    const selected = [...document.querySelectorAll("#options input:checked")].map((input) => Number(input.value));
    if (!selected.length) return { error: "Selecciona al menos una opción antes de corregir." };
    return { selected };
  }

  function checkAnswer() {
    const q = session[current];
    if (!q || responses[q.id]) return;
    const response = readResponse(q);
    if (response.error) {
      $("#choice-error").textContent = response.error;
      return;
    }
    $("#choice-error").textContent = "";
    const correct = grade(q, response);
    responses[q.id] = { ...response, correct };
    const previous = progress[q.id] || { tries: 0 };
    progress[q.id] = { tries: previous.tries + 1, lastCorrect: correct };
    try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch {}
    updateStats();
    showQuestion();
    document.dispatchEvent(new CustomEvent("robotest:answer", {
      detail: { id: q.id, correct, tag: sessionTag },
    }));
    $("#feedback").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function showResult() {
    $("#quiz").hidden = true;
    $("#result").hidden = false;
    const right = Object.values(responses).filter((r) => r.correct).length;
    const wrong = session.length - right;
    $("#result-title").textContent = `Has acertado ${right} de ${session.length}`;
    $("#result-text").textContent = wrong
      ? `Has fallado ${wrong}. Puedes repetir solo los fallos de esta sesión o elegir «Falladas» en los filtros para repasar tus errores acumulados.`
      : "¡Todas correctas! Cambia los filtros para practicar otro bloque o haz un simulacro nuevo.";
    $("#repeat-button").hidden = !wrong;
    document.dispatchEvent(new CustomEvent("robotest:finish", {
      detail: { tag: sessionTag, right, total: session.length },
    }));
    $("#result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("#start-button").addEventListener("click", buildSession);
  $("#check-button").addEventListener("click", checkAnswer);
  $("#next-button").addEventListener("click", () => {
    current++;
    showQuestion();
    if (current < session.length) $("#quiz").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#prev-button").addEventListener("click", () => { current--; showQuestion(); });
  $("#exit-button").addEventListener("click", () => { $("#quiz").hidden = true; $("#filters").scrollIntoView({ behavior: "smooth" }); });
  $("#repeat-button").addEventListener("click", () => {
    session = shuffle(session.filter((q) => !responses[q.id]?.correct));
    responses = {};
    current = 0;
    $("#result").hidden = true;
    $("#quiz").hidden = false;
    showQuestion();
    $("#quiz").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#new-button").addEventListener("click", buildSession);
  Object.values(filters).forEach((element) => element.addEventListener("change", updateAvailable));
  updateStats();
}
