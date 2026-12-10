---
title: "L6 — Construcción de mapas (Map building)"
author: "Resumen completo de las diapositivas (versión v8)"
date: "10 de diciembre de 2026"
lang: es-ES
---

# L6 — Construcción de mapas (Map building)

**Bibliografía de referencia:**

- *Probabilistic Robotics*. S. Thrun, W. Burgard, D. Fox. MIT Press (la diapositiva pone 2001).
- *Simultaneous Localization and Mapping for Mobile Robots: Introduction and Methods*. J. A. Fernández-Madrigal y J. L. Blanco Claraco. IGI-Global, 2013.

> **Notación usada en estos apuntes:** las negritas son vectores. $\mathbf{x}_v = [x_v, y_v, \theta_v]^T$ es la pose del robot (la *v* es de *vehicle*), que en todo este tema **se conoce sin error**. $\mathbf{m}_i = [x_i, y_i]^T$ es un landmark del mapa y $\mathbf{m}$, el mapa completo. $\mathbf{z}$ es una observación: en polares $\mathbf{z}_p = [r, \alpha]^T$ (distancia y marcación) y en cartesianas $\mathbf{z}_c = [z_x, z_y]^T$, las dos vistas desde el robot. $\oplus$ es la composición de poses (L3). $Q$ es la covarianza del ruido del sensor. En las rejillas, $m_i$ es una **celda** y $\neg m_i$ significa «la celda está libre».

> **Cómo estudiar este tema para el examen:** en el Parcial 2 no cayó ningún cálculo largo de teoría, así que aquí lo importante es **entender qué hace cada método, qué supone y qué consecuencias tiene**: qué tipo de mapa usa cada sensor, por qué el EKF de mapping no tiene predicción, qué pasa con la covarianza al ver un landmark nuevo, por qué se usan log odds, qué distingue una rejilla de ocupación de un mapa de puntos... Las fórmulas están todas, pero solo hay que saber **aplicar las sencillas y repetidas**: la composición $\mathbf{m} = \mathbf{x} \oplus \mathbf{z}$, la fusión de dos medidas en 1D y el log odds $\ln\frac{p}{1-p}$. Al final tienes las **ideas clave** (sección 8) y las **trampas típicas del test** (sección 9).

> **Ruta de estudio recomendada:** lee en orden; la sección 6 (rejillas de ocupación) es la base de la [práctica 6.3](../../../web/parcial3/P6.3_Occupancy_grid_mapping.html). Después practica con el [test de L6](../../../web/parcial3/index.html?lesson=L6#filters).

---

## Contenidos de la lección

1. **Los problemas de estimación:** localización, mapping y SLAM.
2. **Tipos de mapas:** landmarks, rejilla de ocupación, topológico, semántico y mapas 3D.
3. **Mapas de landmarks:**
   - El problema y el modelo de observación.
   - Dónde está un landmark y con qué incertidumbre.
4. **Mínimos cuadrados (estimación por lotes):** caso lineal, no lineal y la fusión de medidas.
5. **Filtro de Kalman extendido (estimación recursiva).**
6. **Mapas de rejilla de ocupación:** modelo inverso del sensor, log odds y diferencia con un mapa de puntos.
7. **Resumen comparativo.**
8. **Ideas clave y fórmulas que hay que saber.**
9. **Trampas típicas del test.**

El hilo conductor: en L5 el mapa era conocido y se estimaba la pose. En L6 es **al revés**: las poses son conocidas y se estima el mapa. En L7 (SLAM) no se conoce ninguna de las dos cosas.

---

## 1. Los tres problemas de estimación

![Localización, mapping y SLAM: qué se conoce y qué se estima en cada uno](img/01_problemas_estimacion.png)

Los tres problemas buscan lo mismo, **estimar el estado del robot o del entorno a partir de medidas con ruido**. Cambia qué se da por conocido:

| Problema | Qué se estima | Qué se conoce | Distribución | Lección |
|---|---|---|---|---|
| **Localización** | La pose del robot $\mathbf{x}_t$ | El mapa $\mathbf{m}$ | $p(\mathbf{x}_t \mid \mathbf{z}_{1:t}, \mathbf{u}_{1:t}, \mathbf{m})$ | L5 |
| **Mapping** | El mapa $\mathbf{m}$ | Las poses $\mathbf{x}_{1:t}$ | $p(\mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$ | **L6** |
| **SLAM** | Las poses **y** el mapa | Nada (solo medidas y movimientos) | $p(\mathbf{x}_{1:t}, \mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{u}_{1:t})$ | L7 |

Fíjate en la distribución del mapping: **no aparecen los movimientos $\mathbf{u}$**. Como las poses ya se conocen, no hace falta un modelo de movimiento. Esta idea vuelve a salir en el EKF (sección 5): el mapping **no tiene paso de predicción**.

---

## 2. Tipos de mapas

### 2.1. Los cuatro tipos básicos

![Mapa de landmarks, de rejilla de ocupación, topológico y semántico del mismo entorno](img/02_tipos_mapas.png)

El **mismo entorno** se puede representar con distintos niveles de abstracción, según para qué se vaya a usar:

| Tipo | Qué guarda | Características | Para qué sirve |
|---|---|---|---|
| **Landmarks** (*landmark map*) | Un conjunto de puntos característicos (esquinas, puertas, objetos), cada uno con **posición y descriptor** | **Disperso** (*sparse*), basado en características (*feature-based*). Ocupa poco | Localización con cámaras o balizas; SLAM con landmarks |
| **Rejilla de ocupación** (*occupancy grid map*, OGM) | El espacio dividido en celdas; cada celda guarda $P(\text{ocupada})$ | **Discretizado y probabilístico**. Distingue ocupado, libre y **no observado** | Navegación y localización con láser o sonar |
| **Topológico** | Un **grafo**: nodos = lugares (habitaciones, regiones), aristas = conexiones transitables | Ignora el detalle métrico: solo dice qué está conectado con qué | Planificación de alto nivel («ir de la cocina al pasillo») |
| **Semántico** | Regiones con **significado** (oficina, cocina, salón, pasillo) | Asigna etiquetas o funciones a las zonas | Tareas con lenguaje humano («ve a la cocina») |

Una pregunta de otros años preguntaba qué tipos de mapas se usan habitualmente y daba por buena la terna **topológicos, geométricos y semánticos**. «Geométricos» agrupa los métricos: landmarks, rejillas y los mapas 3D.

### 2.2. Mapas geométricos 3D

![Planos, vóxeles, surfels y mallas](img/03_mapas_3d.png)

En 3D hay más opciones. Las cuatro de la diapositiva:

| Representación | Idea |
|---|---|
| **Planos / primitivas geométricas** | Representación **compacta** con elementos geométricos (planos, cajas…) |
| **Vóxeles** | **Discretización volumétrica** del espacio: la versión 3D de la rejilla de ocupación |
| **Surfels** (*surface elements*) | Pequeños parches orientados, normalmente **sin conectividad explícita** entre ellos |
| **Mallas** (*meshes*) | Superficies **conectadas** (triángulos) que describen la geometría |

El tema se centra en los **mapas de landmarks probabilísticos** y las **rejillas 2D**. Las mismas ideas se extienden a 3D.

### 2.3. Qué sensor va con qué mapa

La elección del mapa depende del sensor, porque cada sensor da un tipo de información distinto:

| Sensor | Qué da | Mapa habitual |
|---|---|---|
| Cámara | Puntos característicos reconocibles (con descriptor) | **Landmarks** |
| Intensidad de señal WiFi | Distancia aproximada a antenas identificadas | **Landmarks** |
| Sonar (ultrasonidos) | Distancias a lo largo de un haz | **Rejilla** |
| Escáner láser 2D | Muchas distancias a lo largo de haces | **Rejilla** |

La regla: si el sensor **identifica** cosas concretas (un punto de la imagen, una antena), se usa un mapa de landmarks. Si mide **distancias por haces** sin saber qué ha tocado, se usa una rejilla. Esta asociación salió en la autoevaluación del campus.

---

## 3. Mapas de landmarks: el problema

### 3.1. Planteamiento

![El problema del landmark mapping: modelo de observación, objetivo, hipótesis y métodos](img/04_landmark_mapping.png)

**El problema:** el robot toma un conjunto de medidas $\mathbf{z} = \{\mathbf{z}_k\}$, $k = 1, \ldots, M$. Cada medida depende de la pose del robot $\mathbf{x}$ (**conocida**) y del mapa $\mathbf{m}$ a través del **modelo de observación**:

$$\mathbf{z}_k = h(\mathbf{x}, \mathbf{m}) + \mathbf{e}_k, \qquad \mathbf{e}_k \sim \mathcal{N}(0, Q)$$

- $h(\mathbf{x}, \mathbf{m})$ es la **función de observación**: lo que mediría un sensor perfecto. Relaciona **la pose del robot, el mapa y la medida**.
- $\mathbf{e}_k$ es el ruido del sensor, gaussiano de media cero y covarianza $Q$. **$Q$ es la matriz de covarianza del sensor.**

**El objetivo** es la distribución posterior del mapa, que por Bayes es:

$$p(\mathbf{m} \mid \mathbf{z}, \mathbf{x}) \propto p(\mathbf{z} \mid \mathbf{m}, \mathbf{x})\; p(\mathbf{m})$$

Según lo que se sepa del mapa antes de medir, hay dos estimadores:

| Estimador | Prior $p(\mathbf{m})$ | Qué maximiza |
|---|---|---|
| **MLE** (máxima verosimilitud) | Uniforme: no se sabe nada | Solo la verosimilitud $p(\mathbf{z} \mid \mathbf{m}, \mathbf{x})$ |
| **MAP** (máximo a posteriori) | Un prior informativo | Verosimilitud × prior |

**Hipótesis clave:** las poses $\mathbf{x} = \{\mathbf{x}_{1:k}\}$ se conocen **exactamente**; solo se estiman las posiciones de los landmarks. También se supone conocida la **asociación de datos** (qué medida corresponde a qué landmark).

**Dos métodos:**

- **Mínimos cuadrados (LS):** es el estimador MLE cuando el ruido es gaussiano. Procesa **todas las medidas juntas** (por lotes). Sección 4.
- **Filtro de Kalman (EKF):** estimación bayesiana **recursiva**, medida a medida. Sección 5.

### 3.2. El modelo de observación range-bearing

Un sensor de distancia y marcación (*range-bearing*) mide, para el landmark $\mathbf{m}_i = [x_i, y_i]^T$ visto desde la pose $\mathbf{x}_v$:

$$\mathbf{z}_i = \begin{bmatrix} r_i \\ \alpha_i \end{bmatrix} = \begin{bmatrix} \sqrt{(x_i - x_v)^2 + (y_i - y_v)^2} \\ \operatorname{atan2}(y_i - y_v,\; x_i - x_v) - \theta_v \end{bmatrix} + \begin{bmatrix} e_r \\ e_\alpha \end{bmatrix}, \qquad Q = \begin{bmatrix} \sigma_r^2 & 0 \\ 0 & \sigma_\alpha^2 \end{bmatrix}$$

- La **distancia** es la distancia euclídea entre robot y landmark.
- La **marcación** es el ángulo hacia el landmark en el marco global ($\operatorname{atan2}$) **menos la orientación del robot**: se mide respecto al frente del robot.
- **El modelo es no lineal** en las dos componentes (una raíz y un arcotangente). Por eso harán falta linealizaciones: Gauss-Newton en LS y jacobianos en el EKF.

La verosimilitud de una medida, vista en el plano x-y y después de linealizar, es una **elipse** alrededor de la posición observada.

### 3.3. Dónde está el landmark: $\mathbf{m} = \mathbf{x}_v \oplus \mathbf{z}_c$

Es **la operación más repetida del tema**: pasar una observación, que está en el marco del robot, al marco global. Primero se pasa de polares a cartesianas (en el marco del robot) y después se compone con la pose:

$$\mathbf{z}_c = \begin{bmatrix} z_x \\ z_y \end{bmatrix} = \begin{bmatrix} r\cos\alpha \\ r\sin\alpha \end{bmatrix} \qquad\qquad \mathbf{m} = \mathbf{x}_v \oplus \mathbf{z}_c = \begin{bmatrix} x_v + r\cos(\theta_v + \alpha) \\ y_v + r\sin(\theta_v + \alpha) \end{bmatrix}$$

**Por qué $\theta_v + \alpha$:** $\alpha$ se mide desde el frente del robot; para tener la dirección en el marco global hay que sumarle hacia dónde mira el robot.

**Ejemplo de la diapositiva** (para fijar la idea, no para memorizar): el robot está en $\mathbf{x}_v = [2\,\text{m}, 1\,\text{m}, 30°]^T$ y mide $r = 3$ m, $\alpha = 15°$. La dirección global es $\phi = 30° + 15° = 45°$, así que $\mathbf{m} = [2 + 3\cos 45°,\; 1 + 3\sin 45°]^T \approx [4{,}12,\; 3{,}12]^T$ m.

### 3.4. Con qué incertidumbre

El sensor da la incertidumbre en polares ($Q = \Sigma_{\mathbf{z}_p}$). Para usarla en el mapa hay que **llevarla al marco global**, $\Sigma_{xy}$. Se hace igual que en L4: se propaga la covarianza con los jacobianos de cada transformación, encadenándolos (**regla de la cadena**):

$$\Sigma_{\mathbf{z}_c} = \frac{\partial \mathbf{z}_c}{\partial \mathbf{z}_p}\, \Sigma_{\mathbf{z}_p} \left(\frac{\partial \mathbf{z}_c}{\partial \mathbf{z}_p}\right)^T, \quad \frac{\partial \mathbf{z}_c}{\partial \mathbf{z}_p} = \begin{bmatrix} \cos\alpha & -r\sin\alpha \\ \sin\alpha & r\cos\alpha \end{bmatrix} \qquad\qquad \Sigma_{xy} = \frac{\partial \mathbf{m}}{\partial \mathbf{z}_c}\, \Sigma_{\mathbf{z}_c} \left(\frac{\partial \mathbf{m}}{\partial \mathbf{z}_c}\right)^T$$

Si **también la pose del robot tiene incertidumbre** ($\Sigma_{\mathbf{x}_v}$), y es independiente de la del sensor, se suman las dos contribuciones:

$$\Sigma_{\mathbf{m}} \approx J_{\mathbf{x}_v}\, \Sigma_{\mathbf{x}_v} J_{\mathbf{x}_v}^T + J_{\mathbf{z}}\, \Sigma_{\mathbf{z}} J_{\mathbf{z}}^T$$

![Ejemplo completo: posición del landmark, jacobianos y elipse de incertidumbre](img/05_covarianza_landmark_ejemplo.png)

**Qué hay que entender (más que calcular):**

- $J_{\mathbf{x}_v}$ es de **2×3** (el landmark tiene 2 coordenadas y la pose 3) y $J_{\mathbf{z}}$, de **2×2**.
- El término $r$ de los jacobianos hace que **el error angular pese más cuanto más lejos está el landmark**: un error de 3° a 3 m desplaza el punto unos 16 cm de lado; a 30 m, 1,6 m. Por eso la elipse se estira en perpendicular al rayo cuando el landmark está lejos.
- La covarianza en el marco global **no es diagonal** aunque $Q$ lo sea: al girar, la incertidumbre de distancia y la angular se mezclan en $x$ e $y$.

---

## 4. Mínimos cuadrados: estimación por lotes

### 4.1. El objetivo

Se tienen varias observaciones del mismo landmark desde poses conocidas. **Mínimos cuadrados** busca las coordenadas del landmark que **mejor explican todas las observaciones a la vez**, minimizando los errores al cuadrado, ponderados por la covarianza de cada medida:

$$\mathbf{e}_k = \mathbf{z}_k - h(\mathbf{x}_k, \mathbf{m}), \qquad \hat{\mathbf{m}} = \arg\min_{\mathbf{m}}\; \mathbf{e}^T Q^{-1} \mathbf{e} = \arg\min_{\mathbf{m}}\, [\mathbf{z} - h(\mathbf{m})]^T Q^{-1} [\mathbf{z} - h(\mathbf{m})]$$

- $\mathbf{e} = [\mathbf{e}_1^T \cdots \mathbf{e}_M^T]^T$ apila los errores de **todas** las medidas.
- $Q = \operatorname{diag}(Q_1, \ldots, Q_M)$: cada medida pesa según su precisión ($Q^{-1}$). Las medidas más ruidosas pesan menos.
- Con ruido gaussiano, **mínimos cuadrados equivale a máxima verosimilitud (MLE)**.

**¿Qué tamaño tiene el vector de error?** Una componente por cada número medido. Es una pregunta del campus:

| Sensor | Observaciones | Tamaño de $\mathbf{e}$ |
|---|---|---|
| Range-bearing, $\mathbf{z} = (r, \alpha)$ | 3 poses | $3 \times 2 = \mathbf{6}$ |
| Solo bearing, $z = \alpha$ | 3 poses | $3 \times 1 = \mathbf{3}$ |

### 4.2. Modelo lineal: solución cerrada

Si la observación es lineal, $h(\mathbf{m}) = H\mathbf{m}$, la solución sale directamente:

$$\hat{\mathbf{m}} = (H^T Q^{-1} H)^{-1} H^T Q^{-1} \mathbf{z} \qquad\qquad \Sigma_{\hat{\mathbf{m}}} = (H^T Q^{-1} H)^{-1}$$

Es **exacta** si el modelo es lineal y gaussiano. Es la misma fórmula de mínimos cuadrados ponderados de L5, cambiando la pose por el landmark.

### 4.3. Modelo no lineal: Gauss-Newton

Con el modelo range-bearing, $h$ no es lineal y no hay fórmula cerrada. **Gauss-Newton** lo resuelve **iterando**: linealiza alrededor de la estimación actual $\mathbf{m}_0$, resuelve el problema lineal y repite.

$$h(\mathbf{m}) \approx h(\mathbf{m}_0) + J(\mathbf{m} - \mathbf{m}_0), \quad J = \left.\frac{\partial h}{\partial \mathbf{m}}\right|_{\mathbf{m}_0}$$

$$\boldsymbol{\delta} = (J^T Q^{-1} J)^{-1} J^T Q^{-1} [\mathbf{z} - h(\mathbf{m}_0)], \qquad \mathbf{m}_{\text{new}} = \mathbf{m}_0 + \boldsymbol{\delta}, \qquad \Sigma_{\hat{\mathbf{m}}} \approx (J^T Q^{-1} J)^{-1}$$

**Para qué sirve Gauss-Newton:** para resolver mínimos cuadrados **no lineales**, es decir, encontrar la posición de los landmarks cuando el modelo de observación no es lineal. La covarianza es aproximada porque viene de una linealización.

### 4.4. La idea clave: fusionar medidas

Las diapositivas lo explican con el caso más sencillo: **1D, dos medidas del mismo landmark**.

**Planteamiento.** Dos poses conocidas $x_1$ y $x_2$ miden la distancia al landmark, $z_1$ y $z_2$. Cada medida da una posición «observada» del landmark: $z'_k = x_k + z_k = m + e_k$, con $e_k \sim \mathcal{N}(0, \sigma_k^2)$.

![Producto de las dos verosimilitudes: el máximo está entre las dos medidas, más cerca de la más precisa](img/06_ls_producto_verosimilitudes.png)

**Interpretación con verosimilitudes.** Cada medida da una gaussiana $L_k(m) = p(z'_k \mid m)$. La verosimilitud conjunta es **el producto** $L(m) = L_1(m)\,L_2(m)$, y el estimador MLE es su máximo. En la figura: en $m = z'_1$ la primera vale mucho, pero la segunda casi nada (0,80 × 0,11 = 0,088); en el punto intermedio $\hat m_{\text{MLE}}$ las dos valen algo (0,61 × 0,61 = 0,372), y el producto es máximo.

**Resultado** (con $H = [1\;1]^T$ y $Q = \operatorname{diag}(\sigma_1^2, \sigma_2^2)$ en la fórmula lineal):

$$\hat m = \frac{\sigma_2^2\, z'_1 + \sigma_1^2\, z'_2}{\sigma_1^2 + \sigma_2^2} \qquad\qquad \sigma_{\hat m}^2 = \left(\frac{1}{\sigma_1^2} + \frac{1}{\sigma_2^2}\right)^{-1} = \frac{\sigma_1^2\sigma_2^2}{\sigma_1^2 + \sigma_2^2}$$

**Lo que hay que saber interpretar:**

- $\hat m$ es una **media ponderada**: queda **más cerca de la medida con menor varianza**. Fíjate en el cruce: $z'_1$ va multiplicada por la varianza de la **otra** medida. Si $\sigma_1 \gg \sigma_2$, $\hat m \approx z'_2$.
- $\sigma_{\hat m}^2$ es **menor que las dos varianzas**: combinar medidas independientes **siempre reduce la incertidumbre**.
- Con $N$ medidas de igual varianza $\sigma^2$: $\hat m = \frac{1}{N}\sum z'_k$ (la media) y $\sigma_{\hat m}^2 = \sigma^2 / N$. **Más medidas → estimación más precisa.** Aunque el sensor sea muy ruidoso, con suficientes observaciones el mapa acaba siendo preciso.
- Con varianzas distintas: $\hat m = \dfrac{\sum z'_k/\sigma_k^2}{\sum 1/\sigma_k^2}$, $\;\sigma_{\hat m}^2 = \left(\sum 1/\sigma_k^2\right)^{-1}$.

**Mini ejemplo.** Dos medidas del mismo landmark, $z'_1 = 4$ m con $\sigma_1^2 = 1$ y $z'_2 = 6$ m con $\sigma_2^2 = 1$. Como pesan igual, $\hat m = 5$ m y $\sigma_{\hat m}^2 = 1/2$: la incertidumbre se ha reducido a la mitad.

### 4.5. De lotes a recursivo

![Mínimos cuadrados por lotes frente a estimación bayesiana recursiva](img/07_batch_vs_recursivo.png)

| | **Mínimos cuadrados (batch)** | **Estimación bayesiana recursiva** |
|---|---|---|
| Cuándo calcula | Al final, con **todas las medidas acumuladas** | **Cada vez que llega una medida** |
| Qué guarda | Todas las observaciones | Solo la estimación anterior (que **resume** el pasado) y su incertidumbre |
| Fórmula | $\hat{\mathbf{m}} = \arg\min \sum_k \mathbf{e}_k^T Q_k^{-1} \mathbf{e}_k$ | $p(\mathbf{m} \mid \mathbf{z}_{1:t}) \propto p(\mathbf{z}_t \mid \mathbf{m}, \mathbf{x}_t)\, p(\mathbf{m} \mid \mathbf{z}_{1:t-1})$ |
| Información previa | No la usa (MLE) | La usa: el posterior anterior es el prior del siguiente paso |

**Puente al filtro de Kalman:** si el posterior se aproxima por una gaussiana, la estimación recursiva **es** el filtro de Kalman (caso lineal) o el **EKF** (caso no lineal). Es el **mismo problema de mapping con otra estrategia**: LS = optimización por lotes; KF/EKF = actualización recursiva.

**Limitación de LS:** en su forma básica procesa un conjunto fijo de medidas de golpe; **no está pensado para ir incorporando una secuencia de observaciones** sobre la marcha. Para eso está el enfoque recursivo, que además permite usar **información previa** (prior).

---

## 5. Filtro de Kalman extendido: estimación recursiva

### 5.1. Planteamiento e hipótesis

El mapa son $N$ landmarks, $\mathbf{m} = \{\mathbf{m}_1, \ldots, \mathbf{m}_N\}$, y se quiere $p(\mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$: el mapa dadas las observaciones y las poses conocidas. Dos hipótesis lo simplifican todo:

1. **Los landmarks se estiman de forma independiente.** Cada uno depende solo de sus propias observaciones: $p(\mathbf{m}_i \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t}) = p(\mathbf{m}_i \mid \mathbf{z}_{i,1:t}, \mathbf{x}_{1:t})$. Con priors y ruido independientes, el posterior del mapa es un producto: $p(\mathbf{m} \mid \mathbf{z}, \mathbf{x}) = \prod_k p(\mathbf{m}_k \mid \mathbf{z}_k, \mathbf{x})$. **Cada landmark puede llevar su propio EKF.**
2. **El mapa es estático.** El modelo de transición es $\mathbf{m}_t = \mathbf{m}_{t-1}$, es decir, $A = I$, $B = 0$ y sin ruido ($\varepsilon = 0$).

**Consecuencia de la hipótesis 2: no hace falta el paso de predicción.** Predecir un mapa que no se mueve deja todo igual: $\bar{\boldsymbol\mu}_k = \boldsymbol\mu_k$ y $\bar P_k = P_k$. Una pregunta del campus enseñaba un `xEst`/`PEst` y su `xPred`/`PPred` **idénticos** y preguntaba qué problema era: **mapping**. En localización o SLAM, la predicción cambiaría la pose y aumentaría la covarianza.

También se supone la **asociación de datos conocida**: cada observación trae el identificador del landmark ($f_k$).

### 5.2. El algoritmo

![Algoritmo del EKF de mapping: landmark nuevo o existente](img/08_ekf_mapping_algoritmo.png)

**Datos:** las poses del robot (conocidas) y la covarianza del sensor $Q$. **Inicialización:** el mapa empieza **vacío**, $\mathbf{m} = \varnothing$.

Para cada pose y cada observación $\mathbf{z}_k$:

- **¿Es un landmark nuevo?** → **se añade** al mapa (5.3).
- **¿Ya estaba en el mapa?** → **corrección del EKF** para ese landmark (5.4).

### 5.3. Landmark nuevo: se amplía el estado

![Inicialización de un landmark nuevo](img/09_ekf_nuevo_landmark.png)

1. **Se pasa la observación a coordenadas globales:** $\mathbf{m}_{\text{new}} = \mathbf{x}_v \oplus \mathbf{z}_c = [x_v + r\cos(\theta_v + \alpha),\; y_v + r\sin(\theta_v + \alpha)]^T$.
2. **Se añade al vector de estado y a la covarianza:**

$$\bar{\boldsymbol\mu}_m \leftarrow \begin{bmatrix} \bar{\boldsymbol\mu}_m \\ x_{\text{new}} \\ y_{\text{new}} \end{bmatrix} \qquad \bar P_m \leftarrow \begin{bmatrix} \bar P_m & 0 \\ 0 & Q_{\text{new}} \end{bmatrix}, \qquad Q_{\text{new}} = J\, \Sigma_{r,\alpha} J^T$$

**Qué hay que entender:**

- El vector de estado **no tiene tamaño fijo**: crece 2 componentes por cada landmark nuevo. La covarianza **aumenta de tamaño** ($2n \times 2n$ para $n$ landmarks en 2D).
- $Q_{\text{new}}$ es la incertidumbre del sensor **llevada a x-y** con el jacobiano (sección 3.4).
- Los bloques fuera de la diagonal son **cero**: **no hay correlación cruzada** con los landmarks anteriores, **porque la pose del robot se supone conocida**. Si la pose tuviera error, todos los landmarks vistos desde ella compartirían ese error y quedarían correlacionados (eso pasa en SLAM, L7).

### 5.4. Landmark ya conocido: corrección del EKF

![Corrección de un landmark existente en cuatro pasos](img/10_ekf_landmark_existente.png)

| Paso | Fórmula | Qué significa |
|---|---|---|
| 1. Predicción trivial | $\bar{\boldsymbol\mu}_k = \boldsymbol\mu_k,\;\; \bar P_k = P_k$ | No hay modelo de movimiento para el landmark: el mapa es estático |
| 2. Observación esperada | $\hat{\mathbf{z}}_k = h(\mathbf{x}_v, \bar{\boldsymbol\mu}_k)$, $\;H_k = \left.\frac{\partial h}{\partial \mathbf{m}}\right\rvert_{\bar{\boldsymbol\mu}_k}$ | Qué debería medir el sensor si el landmark estuviera donde creemos |
| 3. Innovación y ganancia | $\mathbf{v}_k = \mathbf{z}_k - \hat{\mathbf{z}}_k$, $\;S_k = H_k \bar P_k H_k^T + Q$, $\;K_k = \bar P_k H_k^T S_k^{-1}$ | **Innovación** = diferencia entre lo medido y lo esperado |
| 4. Corrección | $\boldsymbol\mu_k^+ = \bar{\boldsymbol\mu}_k + K_k \mathbf{v}_k$, $\;P_k^+ = (I - K_k H_k)\bar P_k$ | El posterior combina la estimación anterior y la medida nueva |

Es el mismo EKF de L5 con dos diferencias: **no hay predicción** y **el estado es el landmark**, no la pose. Por eso $H_k$ es la derivada respecto a $\mathbf{m}$.

### 5.5. Qué le pasa a la incertidumbre

- **Cada vez que se re-observa un landmark, su incertidumbre disminuye** (la elipse se encoge). La corrección solo puede reducir la covarianza; como no hay predicción, nada la vuelve a hacer crecer.
- La incertidumbre de un landmark observado varias veces **puede ser menor que la del sensor**: es la fusión de medidas de la sección 4.4. Por eso es **falso** que «la incertidumbre de un landmark sea siempre igual o mayor que la del sensor».
- La **media** sí puede empeorar en una actualización concreta: si llega una medida con mucho ruido, el landmark se desplaza en esa dirección. La incertidumbre (la covarianza) baja igualmente, porque no depende del valor medido.
- La covarianza del mapa es **diagonal por bloques de 2×2**, uno por landmark: **no hay correlaciones entre landmarks**.

---

## 6. Mapas de rejilla de ocupación

### 6.1. La rejilla

El entorno se divide en $I \times J$ **celdas**, cada una un trozo pequeño de espacio. El mapa se puede ver como una matriz $m_{ij}$ o como un vector:

$$\mathbf{m} = \{m_1, \ldots, m_k, \ldots, m_N\}, \qquad N = I \cdot J, \qquad k = (i-1)\,J + j$$

**Cada celda es una variable aleatoria binaria:** $m_k \in \{0, 1\}$, con $0$ = **libre** y $1$ = **ocupada**. No se sabe cuál de las dos es, así que se estima su **probabilidad de estar ocupada**:

$$p_k = P(m_k = 1 \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$$

**El problema de mapping** es estimar el posterior de todo el mapa, $P(\mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$. Con una rejilla de 100×100 celdas binarias habría $2^{10\,000}$ mapas posibles: imposible. **Hipótesis que lo hace manejable:** la ocupación de cada celda es **independiente** de las demás, dadas las observaciones y las poses:

$$P(\mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t}) \approx \prod_{k=1}^{N} P(m_k \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$$

Así **cada celda se estima por separado**, con un filtro de Bayes binario por celda. Dos detalles de la fórmula: el mapa **no lleva índice $t$** porque es estático, y la independencia es una aproximación (en realidad, las celdas vecinas de una pared están relacionadas).

**Para qué sirve:** navegación y localización con sensores de haces, **sonar y láser**. Una rejilla distingue **ocupado, libre y no observado**.

### 6.2. Cómo se lee una rejilla

La rejilla se muestra como una imagen en escala de grises. Normalmente se pinta **la imagen inversa de la probabilidad** (más probabilidad de ocupación = más oscuro):

| Color | $P(\text{ocupada})$ | Significado |
|---|---|---|
| **Negro** | ≈ 1 | Ocupada (obstáculo) |
| **Gris** | ≈ 0,5 | **Máxima incertidumbre**: espacio **no observado** |
| **Blanco** | ≈ 0 | **Libre** |

Ojo: la diapositiva 24 describe el **valor del píxel** de la imagen (cerca de 0 = oscuro = ocupado; cerca de 1 = blanco = libre), que es justo $1 - P(\text{ocupada})$. Si te preguntan por la **probabilidad** de la celda: 0 = libre, 1 = ocupada.

**Estado inicial:** todas las celdas empiezan con $P = 0{,}5$, es decir, **no observadas**. Por eso un mapa a medio construir es gris salvo por donde ya ha pasado el láser.

### 6.3. El modelo inverso del sensor

![Modelo inverso del sensor: celdas libres antes del impacto, ocupadas en el extremo y sin información más allá](img/11_modelo_inverso.png)

El modelo de observación «normal» (L4) da $p(\mathbf{z} \mid \mathbf{x}, \mathbf{m})$: qué se mide dado el mapa. Para construir una rejilla interesa lo contrario: **dada una medida y la pose, qué probabilidad tiene cada celda de estar ocupada**, $P(m_i \mid \mathbf{z}_t, \mathbf{x}_t)$. Eso es el **modelo inverso del sensor**.

**La idea:** **un solo haz** de láser con distancia medida $r$ aporta evidencia sobre **muchas celdas**:

| Celdas | Evidencia | $P(m_i \mid z_t, \mathbf{x}_t)$ (ejemplo de las diapositivas) |
|---|---|---|
| **Atravesadas por el haz antes del impacto** | **Libre**: el haz pasó por ellas sin chocar | $< 0{,}5$, por ejemplo 0,3 |
| **Cerca del extremo medido** | **Ocupada**: ahí rebotó el haz | $> 0{,}5$, por ejemplo 0,9 |
| **Más allá del extremo** | **Ninguna**: el haz no llegó | $0{,}5$ |

**Idea principal:** el modelo inverso convierte **una observación en evidencia de ocupación para muchas celdas** de la rejilla.

### 6.4. La actualización bayesiana de una celda

Se quiere actualizar $P(m_i \mid z_{1:t}, x_{1:t})$ cada vez que llega una medida. La derivación sigue estos pasos (lo importante es la idea de cada paso, no el álgebra):

1. **Bayes** sobre la última medida $z_t$: $P(m_i \mid z_{1:t}, x_{1:t}) = \dfrac{P(z_t \mid m_i, z_{1:t-1}, x_{1:t})\, P(m_i \mid z_{1:t-1}, x_{1:t})}{P(z_t \mid z_{1:t-1}, x_{1:t})}$.
2. **Markov:** si se sabe si la celda está ocupada, la medida actual solo depende de ella y de la pose actual, $P(z_t \mid m_i, z_{1:t-1}, x_{1:t}) = P(z_t \mid m_i, x_t)$.
3. **Bayes otra vez**, para darle la vuelta a ese término y que aparezca el **modelo inverso** $P(m_i \mid z_t, x_t)$; y la ocupación de la celda **no depende de dónde esté el robot**, $P(m_i \mid x_t) = P(m_i)$.

El resultado, que en las diapositivas es la ecuación (1):

$$P(m_i \mid z_{1:t}, x_{1:t}) = \frac{P(m_i \mid z_t, x_t)\; p(z_t \mid x_t)}{P(m_i)} \cdot \frac{P(m_i \mid z_{1:t-1}, x_{1:t-1})}{p(z_t \mid z_{1:t-1}, x_{1:t})}$$

Tiene tres ingredientes útiles (el **modelo inverso**, el **valor anterior** de la celda y el **prior** $P(m_i)$) y dos **factores de escala** ($p(z_t \mid x_t)$ y $p(z_t \mid z_{1:t-1}, x_{1:t})$) que no se saben calcular. Es una expresión difícil de aplicar… pero tiene arreglo.

### 6.5. Log odds: la actualización que sí se usa

**El truco:** escribir la misma ecuación para la celda **libre** (ecuación (2), con $\neg m_i$) y **dividir** (1) entre (2). Los factores de escala son los mismos en las dos y **se cancelan**. Después se toma el **logaritmo** para que los productos pasen a ser sumas:

$$\underbrace{\ln \frac{P(m_i \mid z_{1:t}, x_{1:t})}{P(\neg m_i \mid z_{1:t}, x_{1:t})}}_{l_t(m_i)} = \underbrace{\ln \frac{P(m_i \mid z_t, x_t)}{P(\neg m_i \mid z_t, x_t)}}_{\tau_t(m_i)} + \underbrace{\ln \frac{P(m_i \mid z_{1:t-1}, x_{1:t-1})}{P(\neg m_i \mid z_{1:t-1}, x_{1:t-1})}}_{l_{t-1}(m_i)} \;\underbrace{-\; \ln \frac{P(m_i)}{P(\neg m_i)}}_{l_0(m_i)}$$

El cociente $\frac{P}{1-P}$ se llama **odds** (probabilidad de que ocurra entre probabilidad de que no ocurra), y su logaritmo, **log odds**. La actualización recursiva queda:

$$\boxed{l_t(m_i) = \tau_t(m_i) + l_{t-1}(m_i) + l_0(m_i)}$$

| Término | Qué es | Cómo se obtiene |
|---|---|---|
| $l_t(m_i)$ | Log odds de la celda **después** de la medida $t$ | La suma |
| $\tau_t(m_i)$ | **Evidencia nueva** que aporta la medida $t$ | Del modelo inverso: $\ln\frac{P(m_i \mid z_t, x_t)}{1 - P(m_i \mid z_t, x_t)}$ |
| $l_{t-1}(m_i)$ | Log odds **anterior** | Lo que ya tenía guardado la celda |
| $l_0(m_i)$ | Término del **prior**, constante | $-\ln\frac{P(m_i)}{1-P(m_i)}$. Con el prior habitual, $P(m_i) = 0{,}5$, vale **0** |

**Ojo con el signo de $l_0$.** Las diapositivas meten el signo menos dentro de $l_0$ y por eso lo **suman**. En Thrun se escribe $l_t = l_{t-1} + \tau_t - l_0$ con $l_0 = \ln\frac{P(m)}{1 - P(m)}$. Es lo mismo. Con prior 0,5 da igual, porque $l_0 = 0$.

**Por qué log odds (la pregunta conceptual más probable del tema):**

- **Se cancelan los factores de escala** que no se sabían calcular.
- **Actualizar es sumar:** cada medida **acumula** su evidencia $\tau_t$. Es rápido y numéricamente estable.
- **No se satura.** La probabilidad vive en $(0, 1)$ y, cerca de 0 o de 1, se queda «pegada»: hace falta muchísima evidencia para moverla. El log odds vive en $(-\infty, +\infty)$, así que siempre puede seguir subiendo o bajando. Si un obstáculo desaparece, unas cuantas observaciones de «libre» devuelven la celda a valores negativos.
- El signo dice qué opina la celda: $l > 0$ → más probable ocupada; $l < 0$ → más probable libre; $l = 0$ → $P = 0{,}5$, no se sabe.

Por tanto, lo que aporta el log odds es la **probabilidad relativa de ocupación** (ocupada frente a libre), en una escala en la que las evidencias se suman.

### 6.6. Recuperar la probabilidad

Para pintar el mapa o decidir si una celda está ocupada hay que volver a la probabilidad. Despejando $P$ de $l = \ln\frac{P}{1-P}$:

$$e^{l_t} = \frac{P}{1-P} \;\Rightarrow\; P(m_i \mid z_{1:t}, x_{1:t}) = \frac{e^{l_t(m_i)}}{1 + e^{l_t(m_i)}} = 1 - \frac{1}{1 + e^{l_t(m_i)}}$$

Es la función **sigmoide**: $l = 0 \to P = 0{,}5$; $l \to +\infty \to P \to 1$; $l \to -\infty \to P \to 0$.

### 6.7. Los valores a lo largo de un haz

![Modelo inverso a lo largo de un haz y su evidencia en log odds](img/12_log_odds_haz.png)

Con los valores del modelo inverso de las diapositivas, la evidencia $\tau_t$ de cada tramo del haz es:

| Tramo del haz | $P(m_i \mid z_t, x_t)$ | $\tau_t = \ln\frac{P}{1-P}$ | Efecto en la celda |
|---|---|---|---|
| Antes del impacto | 0,3 | $\ln\frac{0{,}3}{0{,}7} = -0{,}85$ | Baja: **más libre** |
| En el impacto | 0,9 | $\ln\frac{0{,}9}{0{,}1} = +2{,}19$ | Sube: **más ocupada** |
| Más allá | 0,5 | $\ln\frac{0{,}5}{0{,}5} = 0$ | **No cambia** |

**Ejemplo para fijar la idea.** Una celda empieza con $l_0 = 0$ ($P = 0{,}5$) y dos haces impactan en ella: $l = 0 + 2{,}19 + 2{,}19 = 4{,}38$. Su probabilidad es $P = 1 - \frac{1}{1 + e^{4{,}38}} \approx 0{,}988$. Si después un haz la atraviesa, $l = 4{,}38 - 0{,}85 = 3{,}53$ ($P \approx 0{,}97$): sigue pareciendo ocupada, pero algo menos.

Lo esencial: **solo $\tau_t$ se calcula a partir de la medida nueva**; el resto es lo que ya había. Y solo se actualizan las celdas **a lo largo de cada haz**.

### 6.8. Rejilla de ocupación frente a mapa de puntos

![Rejilla de ocupación y el mapa de puntos que sale al umbralizarla](img/13_ogm_vs_puntos.png)

Un **mapa de puntos** guarda solo dónde hay obstáculos: se obtiene, por ejemplo, quedándose con las celdas con $P(m_i \mid z_{1:t}, x_{1:t}) > T$ (un umbral). Al hacerlo se pierde información:

- En la **rejilla** se distingue el **espacio libre** (blanco: el láser lo atravesó) del **no observado** (gris: nadie sabe qué hay).
- En el **mapa de puntos** las dos cosas son «ausencia de punto»: **no se pueden distinguir**.

Esta diferencia importa para navegar: un planificador puede ir por el espacio libre, pero no debería meterse en el no observado.

---

## 7. Resumen comparativo

![Resumen del tema: mapas de landmarks y rejillas de ocupación](img/14_resumen_mapping.png)

**Objetivo común:** $p(\mathbf{m} \mid \mathbf{z}, \mathbf{x})$, el mapa a partir de las medidas y de las poses conocidas.

| | **Mapas de landmarks** | **Rejillas de ocupación** |
|---|---|---|
| Qué es el mapa | Lista de landmarks con posición (y descriptor) | Rejilla de celdas binarias |
| Qué se estima | La posición $(x, y)$ de cada landmark (con asociación de datos conocida) | $P(m_i = 1 \mid \mathbf{z}_{1:t}, \mathbf{x}_{1:t})$ de cada celda |
| Cómo | **LS** (por lotes) o **EKF** (recursivo) | **Log odds** recursivo: $l_t = \tau_t + l_{t-1} + l_0$ |
| Independencia | Entre landmarks | Entre celdas |
| Sensores típicos | Cámaras, balizas, WiFi | Láser, sonar |

| | **Mínimos cuadrados** | **EKF** |
|---|---|---|
| Tipo | Por lotes: todas las medidas a la vez | Recursivo: medida a medida |
| No linealidad | Gauss-Newton (iterando) | Jacobiano $H_k$ en cada corrección |
| Información previa | No (MLE) | Sí (posterior anterior = prior) |
| Predicción | No aplica | Trivial: el mapa no se mueve |

---

## 8. Ideas clave y fórmulas que hay que saber

**Las fórmulas sencillas (y repetidas):**

- **Landmark en el marco global:** $\mathbf{m} = \mathbf{x}_v \oplus \mathbf{z}_c = [x_v + r\cos(\theta_v + \alpha),\; y_v + r\sin(\theta_v + \alpha)]^T$.
- **Fusión de dos medidas en 1D:** $\hat m = \dfrac{\sigma_2^2 z'_1 + \sigma_1^2 z'_2}{\sigma_1^2 + \sigma_2^2}$, $\;\sigma_{\hat m}^2 = \dfrac{\sigma_1^2\sigma_2^2}{\sigma_1^2 + \sigma_2^2}$; con $N$ iguales, $\sigma^2/N$.
- **Log odds:** $l = \ln\frac{P}{1-P}$; $\;l_t = \tau_t + l_{t-1} + l_0$; $\;P = 1 - \frac{1}{1+e^{l}}$. Valores: $P = 0{,}5 \leftrightarrow l = 0$; $0{,}9 \to 2{,}19$; $0{,}3 \to -0{,}85$.

**Las ideas:**

1. Mapping = estimar el mapa **con las poses conocidas**. No hay modelo de movimiento.
2. Landmarks: disperso, para sensores que identifican. Rejilla: denso, para sensores de haces. Topológico: grafo de lugares. Semántico: regiones con significado.
3. Mínimos cuadrados = MLE con ruido gaussiano. Lineal: fórmula cerrada. No lineal: **Gauss-Newton**.
4. Fusionar medidas independientes **reduce siempre la varianza**; la estimación queda **más cerca de la medida más precisa**.
5. EKF de mapping: **sin predicción** (mapa estático), landmarks **independientes**, covarianza **diagonal por bloques**. Un landmark nuevo **amplía** el estado y la covarianza sin correlaciones cruzadas. Re-observar **reduce** la incertidumbre.
6. Rejilla: celdas **binarias e independientes**; prior 0,5 = **no observado**; el **modelo inverso** reparte la evidencia de un haz (libre antes, ocupada en el extremo, nada después).
7. Log odds: los factores de escala se cancelan, actualizar es **sumar** y **no se satura**.
8. Una rejilla distingue **libre de no observado**; un mapa de puntos, no.

---

## 9. Trampas típicas del test

| Afirmación | ¿Correcta? | Por qué |
|---|---|---|
| «En el EKF de mapping, la predicción aumenta la incertidumbre del mapa» | **No** | No hay predicción: el mapa es estático y $\bar P = P$ |
| «El vector de estado del EKF de mapping tiene tamaño fijo» | **No** | Crece 2 componentes con cada landmark nuevo |
| «La covarianza de un mapa 2D de $n$ landmarks es $n \times n$» | **No** | Es $2n \times 2n$ (2 coordenadas por landmark) |
| «Cuando solo se ven landmarks ya conocidos, la covarianza no cambia» | **No** | Cambia: la corrección la reduce |
| «La incertidumbre de un landmark siempre es ≥ la del sensor» | **No** | Con varias observaciones baja de la del sensor |
| «Al actualizar un landmark, su media puede tener más error» | **Sí** | Una medida mala puede desplazarlo; la covarianza baja igualmente |
| «Un sensor muy ruidoso nunca da un mapa preciso» | **No** | Con suficientes observaciones, $\sigma^2/N$ se hace pequeño |
| «Las celdas de la rejilla empiezan ocupadas» | **No** | Empiezan con $P = 0{,}5$: no observadas |
| «Una celda con $P(\text{ocupada}) = 0$ es espacio desconocido» | **No** | Es espacio **libre**. Desconocido es $P = 0{,}5$ (gris) |
| «Las celdas más allá del impacto se marcan como libres» | **No** | No reciben información ($\tau = 0$) |
| «El log odds se usa porque es más preciso que la probabilidad» | **No exactamente** | Se usa porque cancela los factores de escala, convierte la actualización en una suma y no se satura |
| «Un mapa de puntos distingue libre de no observado» | **No** | Solo la rejilla lo distingue |
| «Mínimos cuadrados es recursivo» | **No** | Es por lotes; el recursivo es el (E)KF |
| «Con 3 observaciones range-bearing, el error de LS tiene dimensión 3» | **No** | Tiene dimensión 6 (2 por observación); sería 3 con un sensor solo de bearing |
