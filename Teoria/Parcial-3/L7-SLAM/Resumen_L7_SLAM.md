---
title: "L7 — SLAM: localización y construcción de mapas simultáneas"
author: "Resumen completo de las diapositivas (versión v6)"
date: "10 de diciembre de 2026"
lang: es-ES
---

# L7 — SLAM: localización y construcción de mapas simultáneas

**Bibliografía de referencia:**

- *Probabilistic Robotics*. S. Thrun, W. Burgard, D. Fox. MIT Press, 2005.
- *Factor Graphs and GTSAM*. Frank Dellaert y Michael Kaess, 2017. <https://gtsam.org/tutorials/intro.html>

> **Notación usada en estos apuntes:** $\mathbf{x}_k = [x_k, y_k, \theta_k]^T$ es la pose del robot en el instante $k$ y $\mathbf{x}_{0:t}$, la **trayectoria** completa. $\mathbf{m}_i = [m_{x_i}, m_{y_i}]^T$ es un landmark y $\mathbf{m}$, el mapa; $L$ es el número de landmarks. $\mathbf{z}$ son las observaciones y $\mathbf{u}$, los movimientos (odometría). $\oplus$ compone poses y $\ominus$ es la composición inversa: $\mathbf{x}_j \ominus \mathbf{x}_i$ es **la pose de $j$ vista desde $i$** (L3). $\Sigma$ es una covarianza y $\Omega = \Sigma^{-1}$, la **matriz de información**.

> **Cómo estudiar este tema para el examen:** es un tema **muy conceptual**. Las preguntas típicas de otros años son de este estilo: qué estima Full SLAM y qué estima Online SLAM, qué es un cierre de bucle y qué efecto tiene, cómo es el vector de estado del EKF-SLAM y su covarianza, qué tamaño tiene un jacobiano, qué diferencia hay entre GraphSLAM y Pose GraphSLAM, qué es un arco (factor) del grafo, con qué se resuelve el grafo… La única fórmula que conviene saber aplicar es la **dimensión del estado del EKF-SLAM, $3 + 2L$**, y entender la función de coste $\sum \mathbf{r}^T \Omega\, \mathbf{r}$. Al final tienes las **ideas clave** (sección 9) y las **trampas típicas del test** (sección 10).

> **Ruta de estudio recomendada:** antes de empezar, repasa el EKF de L5 y el EKF de mapping de L6: el EKF-SLAM es juntar los dos. Después practica con el [test de L7](../../../web/parcial3/index.html?lesson=L7#filters).

---

## Contenidos de la lección

1. **Introducción:** qué es SLAM, Full frente a Online SLAM, la arquitectura y el cierre de bucle.
2. **EKF-SLAM:** estado conjunto, predicción y corrección, cierre de bucle y limitaciones.
3. **SLAM basado en grafos:**
   - Grafos de factores.
   - Grafo de landmarks frente a grafo de poses.
   - Optimización del grafo de poses (Gauss-Newton).
4. **Sistemas SLAM prácticos:** asociación de datos, detección de cierres de bucle y restricciones erróneas.
5. **Resumen:** EKF-SLAM frente a SLAM con grafos.

El índice de las diapositivas también nombra «eficiencia computacional» y «arquitecturas modernas», pero el PDF (v6) salta de la diapositiva 24 a la 27 y esas dos no vienen.

---

## 1. Qué es SLAM

### 1.1. Pose y mapa, los dos desconocidos

![SLAM: estimar a la vez la pose (localización) y el mapa (mapping)](img/01_que_es_slam.png)

En L5 se localizaba el robot con un mapa **conocido**. En L6 se construía el mapa con las poses **conocidas**. En **SLAM** (*Simultaneous Localization and Mapping*) **las dos cosas son desconocidas** y hay que estimarlas **a la vez**:

$$\textbf{SLAM} = \text{estimar la pose} + \text{estimar el mapa, simultáneamente}$$

¿Por qué no se pueden hacer por separado? Porque **están acopladas**: **los errores en la pose afectan al mapa** (si crees estar 1 m más a la izquierda, colocas los landmarks 1 m más a la izquierda) y **los errores en el mapa afectan a la localización** (si un landmark está mal colocado, te localizas mal al verlo). Es el clásico problema del huevo y la gallina: para localizarte necesitas el mapa, y para hacer el mapa necesitas saber dónde estás.

Las observaciones típicas de SLAM son **odometría** (cómo se ha movido el robot) y **sensores de rango** o cámaras (qué ve).

### 1.2. Full SLAM y Online SLAM

![Full SLAM estima toda la trayectoria; Online SLAM, solo la pose actual](img/02_full_online.png)

| | **Full SLAM** | **Online SLAM** |
|---|---|---|
| Qué estima | **Toda la trayectoria** y el mapa | **Solo la pose actual** y el mapa |
| Distribución | $p(\mathbf{x}_{0:t}, \mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{u}_{1:t})$ | $p(\mathbf{x}_t, \mathbf{m} \mid \mathbf{z}_{1:t}, \mathbf{u}_{1:t})$ |
| Variables | $\{\mathbf{x}_0, \mathbf{x}_1, \ldots, \mathbf{x}_t, \mathbf{m}\}$ | $\{\mathbf{x}_t, \mathbf{m}\}$ |
| Método típico | **SLAM con grafos** (sección 3) | **EKF-SLAM** (sección 2) |

En Online SLAM las poses pasadas «se olvidan» (técnicamente, se marginalizan): solo interesa dónde está el robot **ahora**. En Full SLAM se conservan todas, y por eso se pueden corregir a posteriori cuando aparece información nueva.

**Hipótesis de todo el tema:** la **asociación de datos se supone conocida** (se sabe qué landmark ha generado cada medida), salvo en la sección 4, que trata justo de qué pasa cuando no es así.

### 1.3. Arquitectura de un sistema SLAM

![Sensores, front-end, back-end y salidas](img/03_arquitectura.png)

Las medidas se **transforman en restricciones** y luego se **optimizan** para obtener un mapa y una trayectoria consistentes:

| Bloque | Qué hace | Ejemplos |
|---|---|---|
| **Sensores / entradas** | Dan los datos en bruto | Cámara, LiDAR, IMU, odometría |
| **Front-end** | **Construye las restricciones** a partir de los datos | Extracción de características, **asociación de datos**, *scan matching*, **reconocimiento de lugares** |
| **Back-end** | **Optimiza** las restricciones | Estimación del estado, optimización del grafo de factores o de poses, optimización del cierre de bucle |
| **Salidas** | El resultado | **Trayectoria y mapa** |

El front-end y el back-end juntos son el SLAM: **el front-end construye las restricciones y el back-end las optimiza**.

### 1.4. Cierre de bucle (*loop closure*)

![Antes y después de optimizar con un cierre de bucle](img/04_cierre_bucle.png)

**Qué es:** el robot observa un landmark $\mathbf{m}$ desde $\mathbf{x}_0$, recorre el entorno acumulando deriva de odometría y, más tarde (en $\mathbf{x}_6$), **vuelve a observar $\mathbf{m}$**. Esa re-observación crea una restricción entre $\mathbf{x}_0$ y $\mathbf{x}_6$, que son poses **no consecutivas**: es una restricción **no local**.

**Qué efecto tiene:** la restricción del cierre de bucle **corrige la deriva acumulada** y hace que **toda la trayectoria sea globalmente consistente**. Sin cierres de bucle, la incertidumbre de la pose **no deja de crecer**.

**Lo que no es:** el cierre de bucle **no exige volver a la misma pose**. Basta con **reconocer un lugar o un landmark ya observado**, aunque sea desde otra posición u orientación.

---

## 2. EKF-SLAM (para Online SLAM)

### 2.1. Estado conjunto y covarianza

![El estado conjunto del EKF-SLAM y la estructura por bloques de su covarianza](img/05_ekf_slam_estado.png)

En EKF-SLAM, **la pose actual y los landmarks se estiman en un único estado gaussiano**:

$$\mathbf{s}_k = [\mathbf{x}_k^T, \mathbf{m}_1^T, \ldots, \mathbf{m}_L^T]^T, \qquad \mathbf{x}_k = (x_k, y_k, \theta_k),\;\; \mathbf{m}_i = (m_{x_i}, m_{y_i})$$

$$\boxed{\dim(\mathbf{s}_k) = 3 + 2L}$$

3 por la pose y 2 por cada landmark. Con $L = 10$ landmarks, el estado tiene 23 componentes y la covarianza es de 23×23.

La covarianza tiene **estructura por bloques**:

$$\Sigma_k = \begin{bmatrix} \Sigma_{\mathbf{x}_k} & \Sigma_{\mathbf{x}\mathbf{m},k} \\ \Sigma_{\mathbf{x}\mathbf{m},k}^T & \Sigma_{\mathbf{m}_k} \end{bmatrix}$$

| Bloque | Qué es | Tamaño |
|---|---|---|
| $\Sigma_{\mathbf{x}_k}$ | Covarianza de la pose del robot | 3×3 |
| $\Sigma_{\mathbf{m}_k}$ | Covarianza de los landmarks (incluye las correlaciones **entre** landmarks) | 2L×2L |
| $\Sigma_{\mathbf{x}\mathbf{m},k}$ | **Correlación cruzada** entre la pose y los landmarks | 3×2L |

**La idea clave del EKF-SLAM:** las **correlaciones cruzadas** hacen que **observar un solo landmark mejore a la vez la pose y todo el mapa**. Si la pose y los landmarks están correlacionados, al corregir uno se corrigen los demás. Es la gran diferencia con el EKF de mapping de L6, donde la covarianza era diagonal por bloques y cada landmark iba por libre.

Cuando se observa un landmark **por primera vez**, el vector de estado **se amplía** (como en L6).

### 2.2. Predicción y corrección

![Ciclo del EKF-SLAM: predicción con el modelo de movimiento, corrección con las observaciones](img/06_ekf_slam_ciclo.png)

El estado se modela como una gaussiana, $\mathbf{s}_k \sim \mathcal{N}(\boldsymbol\mu_k, \Sigma_k)$, y se actualiza con el ciclo del EKF de L5:

**Predicción** (con el movimiento $\mathbf{u}_k$):

$$\bar{\boldsymbol\mu}_k = g(\boldsymbol\mu_{k-1}, \mathbf{u}_k) = \begin{bmatrix} \mathbf{x}_{k-1} \oplus \mathbf{u}_k \\ \mathbf{m}_{k-1} \end{bmatrix}, \qquad \bar\Sigma_k \approx G_k \Sigma_{k-1} G_k^T + V_k \Sigma_u V_k^T$$

- **Solo cambia la pose del robot.** Los landmarks se copian tal cual: **el mapa es estático**.
- **La incertidumbre normalmente aumenta** (se suma el ruido del movimiento).
- Como la pose está correlacionada con los landmarks, la predicción también modifica las correlaciones cruzadas.

**Corrección** (con las observaciones $\mathbf{z}_k$ de landmarks ya conocidos):

$$\mathbf{z}_k = h(\mathbf{s}_k) + \mathbf{w}, \quad \mathbf{w} \sim \mathcal{N}(0, Q_k)$$

$$K_k = \bar\Sigma_k H_k^T (H_k \bar\Sigma_k H_k^T + Q_k)^{-1}, \qquad \boldsymbol\mu_k = \bar{\boldsymbol\mu}_k + K_k(\mathbf{z}_k - h(\bar{\boldsymbol\mu}_k)), \qquad \Sigma_k = (I - K_k H_k)\bar\Sigma_k$$

- **Las observaciones actualizan a la vez la pose y el mapa.**
- **La incertidumbre se reduce.**

**El EKF-SLAM predice recursivamente con el movimiento y corrige con las observaciones.**

### 2.3. Tamaño del jacobiano de observación

$H_k$ tiene **una fila por cada número medido** y **una columna por cada componente del estado** ($3 + 2L$). Por cada landmark observado:

| Sensor | Medida | Jacobiano por landmark |
|---|---|---|
| Range-bearing | $(r, \alpha)$ | $2 \times (3 + 2L)$ |
| **Solo distancia** (*range-only*) | $r$ | $\mathbf{1 \times (3 + 2L)}$ |
| Solo marcación (*bearing-only*) | $\alpha$ | $1 \times (3 + 2L)$ |

La pregunta del campus era la del *range-only*: **$1 \times (3+2L)$**, con $L$ el número de landmarks **del estado** (no los observados en esa iteración). Casi todo ese jacobiano son ceros: solo son distintas de cero las 3 columnas de la pose y las 2 del landmark observado, porque la medida solo depende de ellos.

### 2.4. El cierre de bucle en el EKF-SLAM

![Cómo crece y decrece la incertidumbre al cerrar un bucle](img/07_ekf_slam_limitaciones.png)

Mientras el robot se mueve sin ver landmarks conocidos, **la incertidumbre se acumula**: las poses y los landmarks nuevos son cada vez menos seguros. Al **re-observar un landmark** (o un lugar) visto hace tiempo, **se reduce la incertidumbre de la pose actual y del mapa**: poses y mapa se vuelven más consistentes.

Cómo se ve en una gráfica del determinante de la covarianza de la pose (pregunta del campus):

- Las **subidas bruscas** aparecen cuando el robot **no observa ningún landmark**: solo hay predicción y la incertidumbre crece.
- Las **bajadas** se deben a la **re-observación de landmarks vistos anteriormente** (cierres de bucle).
- Que el determinante **baje** no es un error: la corrección reduce la covarianza.

En el **Online SLAM**, un cierre de bucle consiste en **re-observar landmarks que ya estaban en el mapa después de un tiempo sin verlos**. No hace falta que la pose coincida con una pose previa, y la incertidumbre de los landmarks re-observados **baja** (no sube). Como en Online SLAM no se guarda la trayectoria, lo que se corrige es la pose **actual** y el mapa, no «toda la trayectoria».

### 2.5. Limitaciones

| Limitación | Por qué |
|---|---|
| **Covarianza densa** | Todas las correlaciones (pose-landmark y landmark-landmark) son distintas de cero |
| **El cálculo crece con el tamaño del mapa** | Cada corrección toca toda la matriz de $(3+2L)\times(3+2L)$: el coste es **cuadrático** en el número de landmarks |
| **Se acumulan errores de linealización** | El EKF linealiza en cada paso; si la estimación se aleja, los jacobianos son malos y los errores no se deshacen |
| **El SLAM a gran escala es difícil** | Por todo lo anterior |

**Ventaja:** su **sencillez** cuando hay **pocos landmarks**. **El EKF-SLAM es conceptualmente importante**, pero el SLAM moderno a gran escala suele usar **optimización con grafos**.

---

## 3. SLAM basado en grafos

### 3.1. La idea

![Trayectoria, observaciones y su representación como grafo](img/08_graph_slam.png)

**SLAM se puede representar como un grafo** en el que **las poses del robot y los landmarks son las variables desconocidas** (nodos) y **están unidas por restricciones de medida** (aristas o «arcos»). Se busca la configuración de poses y mapa que **mejor satisface todas las medidas disponibles** (odometría y observaciones):

$$\hat{\mathbf{x}}_{0:T}, \hat{\mathbf{m}} = \arg\max_{\mathbf{x}_{0:T}, \mathbf{m}}\; p(\mathbf{x}_{0:T}, \mathbf{m} \mid \mathbf{z}, \mathbf{u})$$

| Símbolo | Qué es |
|---|---|
| $\mathbf{x}_{0:T}$ | Poses del robot (la **trayectoria**) |
| $\mathbf{m}$ | Posiciones de los landmarks (el **mapa**) |
| $\mathbf{u}$ | Medidas de odometría o movimiento |
| $\mathbf{z}$ | Observaciones de landmarks |

**Objetivo:** encontrar las estimaciones **más consistentes** de las poses y del mapa ajustando el grafo para que satisfaga las medidas, **incluidas las restricciones no locales (cierres de bucle)**. Como se estiman **todas** las poses, es la forma natural de resolver el **Full SLAM**.

### 3.2. De la máxima verosimilitud al grafo de factores

![Modelo de medida, mínimos cuadrados ponderados e interpretación como grafo de factores](img/09_ml_factor_graph.png)

Cada medida se modela igual que siempre, y de ahí sale un problema de mínimos cuadrados:

1. **Modelo de medida:** $\mathbf{z}_i = \mathbf{h}_i(\mathbf{x}) + \mathbf{w}_i$.
2. **Residuo (error):** $\mathbf{r}_i(\mathbf{x}) = \mathbf{z}_i - \mathbf{h}_i(\mathbf{x})$: lo que se midió menos lo que predicen las variables actuales.
3. **Verosimilitud gaussiana:** $p(\mathbf{z}_i \mid \mathbf{x}) \propto \exp\!\left(-\tfrac{1}{2}\mathbf{r}_i(\mathbf{x})^T \Sigma_i^{-1} \mathbf{r}_i(\mathbf{x})\right)$.

Maximizar la verosimilitud de todas las medidas es minimizar la suma de los exponentes (el logaritmo convierte el producto en suma y el signo menos convierte el máximo en mínimo):

$$\hat{\mathbf{x}} = \arg\max_{\mathbf{x}}\, p(\mathbf{z} \mid \mathbf{x}) = \arg\min_{\mathbf{x}} \sum_i \mathbf{r}_i(\mathbf{x})^T \Sigma_i^{-1} \mathbf{r}_i(\mathbf{x}) = \arg\min_{\mathbf{x}} \sum_i \mathbf{r}_i(\mathbf{x})^T \Omega_i\, \mathbf{r}_i(\mathbf{x}), \qquad \Omega_i = \Sigma_i^{-1}$$

$\Omega_i$ es la **matriz de información**: mide la **confianza** en la medida. Una medida precisa (Σ pequeña) tiene mucha información y pesa mucho en la suma.

**El grafo de factores** es la forma de organizar esa suma: **cada término de medida se convierte en un factor local** del grafo, que solo conecta las pocas variables de las que depende esa medida.

| Elemento | Qué representa |
|---|---|
| Círculo $\mathbf{x}_i$ | Variable de pose |
| Círculo $\mathbf{m}_j$ | Variable de landmark |
| **Factor de odometría** | Movimiento relativo entre **poses consecutivas** ($\mathbf{x}_i \to \mathbf{x}_{i+1}$) |
| **Factor de observación de landmark** | Medida entre una **pose y un landmark** ($\mathbf{x}_i$, $\mathbf{m}_j$) |
| **Factor de cierre de bucle** | Pose relativa entre **poses no consecutivas** ($\mathbf{x}_i$, $\mathbf{x}_j$) |

**Los grafos de factores no sustituyen a la máxima verosimilitud ni a los mínimos cuadrados**: organizan **el mismo objetivo** como un conjunto **disperso** de factores de medida locales.

### 3.3. Qué impone un factor

![Factores de odometría, de observación y de cierre de bucle, y el paso de poses iniciales a optimizadas](img/10_factores.png)

Ejemplo: una medida de **pose relativa** entre $\mathbf{x}_i$ y $\mathbf{x}_j$:

$$\mathbf{z}_{ij} \approx \mathbf{x}_j \ominus \mathbf{x}_i, \qquad \mathbf{r}_{ij} = \mathbf{z}_{ij} - (\mathbf{x}_j \ominus \mathbf{x}_i)$$

**Cada medida restringe solo la configuración relativa de las variables que conecta.** Un factor de odometría no dice dónde está $\mathbf{x}_3$ en el mundo, solo dónde está respecto a $\mathbf{x}_2$.

**De las poses iniciales a las optimizadas:**

1. Las poses iniciales salen de la **odometría**, con deriva.
2. Las restricciones con ruido son **inconsistentes** entre sí (la odometría dice una cosa y el cierre de bucle, otra).
3. La optimización **reduce el error total ponderado**: encuentra la configuración más consistente.
4. **Se fija $\mathbf{x}_0$** para establecer el sistema de referencia. Como todas las restricciones son relativas, si no se fija nada el grafo entero podría trasladarse y girarse sin cambiar el coste (*gauge freedom*).

**Idea clave:** el Graph-SLAM usa restricciones de medida locales (factores) entre variables conectadas para optimizar conjuntamente las poses (y, opcionalmente, los landmarks) y obtener un mapa **globalmente consistente**.

### 3.4. GraphSLAM con landmarks frente a Pose GraphSLAM

![Grafo con landmarks frente a grafo solo de poses](img/11_landmark_vs_pose_graph.png)

| | **GraphSLAM con landmarks** | **Pose GraphSLAM** |
|---|---|---|
| Variables | **Poses $\mathbf{x}_i$ y landmarks $\mathbf{m}_j$** | **Solo poses** $\mathbf{x}_i$ |
| Factores | Odometría + observaciones de landmarks | Odometría + **restricciones de pose relativa** |
| Qué optimiza | Trayectoria y landmarks conjuntamente | **Solo la trayectoria** |
| Landmarks | Son variables explícitas de la optimización | **No** son variables; su información se ha convertido en restricciones entre poses |

**Qué cambia:** la información de los landmarks se **convierte en restricciones de pose relativa**, o los landmarks se **eliminan** (marginalizan). Ejemplos: el front-end estima la pose relativa a partir de características emparejadas, de scans alineados o eliminando landmarks.

**El Pose GraphSLAM es una formulación particular del Graph-SLAM:** solo mantiene las poses del robot como variables y usa restricciones de pose relativa entre ellas.

### 3.5. De dónde salen las restricciones de pose relativa

![Medida de pose relativa y sus tres fuentes](img/13_restricciones_relativas.png)

Una **medida de pose relativa** $\mathbf{z}_{ij}$ dice dónde está la pose $j$ vista desde la pose $i$. Su residuo es $\mathbf{r}_{ij} = \mathbf{z}_{ij} \ominus (\mathbf{x}_j \ominus \mathbf{x}_i)$: la **discrepancia entre la medida y la predicción** con las poses actuales. Hay tres fuentes:

| Fuente | De dónde sale | Tipo |
|---|---|---|
| **Odometría** | Movimiento medido con encoders, IMU… entre **poses consecutivas** | Local |
| **Registro de scans** (*scan registration*) | Alinear dos scans de rango de poses cercanas (ICP, NDT) | Local |
| **Observación común / cierre de bucle** | Re-observar el mismo lugar o landmark | **No local** |

Por eso, lo fundamental para construir un arco del grafo son las **observaciones comunes o los datos de odometría**.

### 3.6. Redundancia y correlación de las restricciones

![Restricciones redundantes y correlacionadas al eliminar un landmark](img/12_redundancia_correlacion.png)

Cuando se elimina un landmark y se convierte en restricciones entre poses hay que tener cuidado con dos cosas. Supón que el landmark $\mathbf{m}_1$ se observa desde $\mathbf{x}_0$, $\mathbf{x}_1$ y $\mathbf{x}_2$, y se crean las restricciones $\mathbf{e}_{01} = \mathbf{m}_1^0 - \mathbf{m}_1^1$, $\mathbf{e}_{12} = \mathbf{m}_1^1 - \mathbf{m}_1^2$ y $\mathbf{e}_{02} = \mathbf{m}_1^0 - \mathbf{m}_1^2$:

1. **Redundancia:** $\mathbf{e}_{02} = \mathbf{e}_{01} + \mathbf{e}_{12}$. La restricción $\mathbf{x}_0$–$\mathbf{x}_2$ no aporta nada nuevo: está totalmente determinada por las otras dos. Si se añade como si fuera independiente, **se cuenta dos veces la misma información** y el optimizador se vuelve demasiado confiado.
2. **Correlación:** $\mathbf{e}_{01}$ y $\mathbf{e}_{12}$ usan **la misma medida** (la de $\mathbf{m}_1$ desde $\mathbf{x}_1$), así que sus errores **son dependientes**: $\operatorname{Cov}(\mathbf{e}_{01}, \mathbf{e}_{12}) = -\Sigma_1 \neq 0$.

**Cómo se resuelve en la práctica:**

- **Mantener el landmark en el grafo** (GraphSLAM con landmarks): la correlación se maneja sola, porque el grafo la representa.
- **Eliminar el landmark conservando las dependencias:** propagar la covarianza conjunta de las restricciones derivadas, $\Sigma_e = J\Sigma_\varepsilon J^T$, que tiene bloques fuera de la diagonal distintos de cero.

**Conclusión:** al eliminar landmarks compartidos hay que **conservar las correlaciones** entre las restricciones de pose.

---

## 4. Optimización del grafo de poses

### 4.1. La función de coste

![Construcción y optimización de un grafo de poses pequeño](img/14_ejemplo_pose_graph.png)

Para un grafo con aristas $E$ (los pares de poses con restricción), el objetivo global es:

$$\boxed{E(\mathbf{x}) = \sum_{(i,j) \in E} \mathbf{r}_{ij}^T\, \Omega_{ij}\, \mathbf{r}_{ij}}$$

- **Cada factor aporta un término de error ponderado.**
- $\Omega_{ij}$ es la matriz de información (la confianza) de esa restricción.
- El grafo **convierte restricciones locales en un único problema de optimización global**.

En el ejemplo de las diapositivas hay cuatro poses, tres factores de odometría ($\mathbf{r}_{01}, \mathbf{r}_{12}, \mathbf{r}_{23}$) y un cierre de bucle ($\mathbf{r}_{03}$). Se **fija $\mathbf{x}_0$** como referencia y se optimizan $\mathbf{x}_1, \mathbf{x}_2, \mathbf{x}_3$.

**Idea clave:** la optimización del grafo de poses **minimiza el residuo ponderado total** de todos los factores para obtener la trayectoria más consistente. Si los ciclos del grafo son inconsistentes (la odometría y el cierre de bucle no cuadran), **aumenta el error cuadrático**, y el optimizador lo reparte.

### 4.2. Gauss-Newton

![Linealizar, resolver el paso lineal y actualizar](img/15_gauss_newton.png)

El grafo se resuelve con **Gauss-Newton**, igual que los mínimos cuadrados no lineales de L5 y L6:

1. **Linealizar los residuos** alrededor de la estimación actual $\mathbf{x}^{(k)}$: $\;\mathbf{r}(\mathbf{x}^{(k)} \oplus \Delta\mathbf{x}) \approx \mathbf{r}(\mathbf{x}^{(k)}) + J\Delta\mathbf{x}$.
2. **Resolver el paso lineal de mínimos cuadrados:** $\;(J^T\Omega J)\,\Delta\mathbf{x} = -J^T\Omega\,\mathbf{r}$.
3. **Actualizar e iterar:** $\;\mathbf{x}^{(k+1)} = \mathbf{x}^{(k)} \oplus \Delta\mathbf{x}$. Se recalculan residuos y jacobianos y se repite hasta que $\Delta\mathbf{x}$ es pequeño o el coste deja de bajar.

**Por qué es eficiente:** la matriz $H = J^T\Omega J$ (la **hessiana** aproximada) es **dispersa** (*sparse*), porque **cada factor solo involucra unas pocas poses**. Esta dispersión es la razón por la que el SLAM con grafos escala a problemas grandes y el EKF-SLAM (con covarianza densa) no.

**Por qué hay que iterar:** en 2D y 3D los residuos son **no lineales por las rotaciones** (los senos y cosenos de la composición de poses), así que **una sola resolución no basta**. La convergencia se nota en que el coste total $E(\mathbf{x})$ baja, los incrementos $\Delta\mathbf{x}$ se hacen pequeños y la trayectoria apenas cambia entre iteraciones.

### 4.3. Ejemplo en 1D: cómo se reparte la inconsistencia

![Grafo de poses en 1D: medidas, residuos lineales y solución](img/16_ejemplo_1d.png)

Es el ejemplo de las diapositivas. No hace falta saber resolverlo, pero sí **entender qué pasa**.

- **Medidas:** odometría $z_{01} = 1{,}0$, $z_{12} = 1{,}1$, $z_{23} = 0{,}9$ y cierre de bucle $z_{03} = 2{,}8$. Se fija $x_0 = 0$.
- **Estimación inicial (solo odometría):** $\mathbf{x} = [0;\; 1{,}0;\; 2{,}1;\; 3{,}0]$.
- **La inconsistencia:** la odometría dice que de $x_0$ a $x_3$ hay $1{,}0 + 1{,}1 + 0{,}9 = 3{,}0$; el cierre de bucle dice 2,8. Sobran 0,2.
- **Solución (pesos iguales):** $x_1 = 0{,}95$, $x_2 = 2{,}00$, $x_3 = 2{,}85$.

**Interpretación:** los 0,2 de discrepancia **se reparten entre las cuatro restricciones**: cada tramo de odometría se acorta 0,05 y el cierre de bucle se alarga 0,05 (todos los residuos valen 0,05 en valor absoluto). Ninguna medida se cumple exactamente, pero el conjunto es el más consistente posible. En este caso 1D lineal **basta con una resolución de mínimos cuadrados**, sin iterar.

---

## 5. Sistemas SLAM prácticos

### 5.1. Asociación de datos y detección de cierres de bucle

![Buscar candidatos, verificarlos y añadir el factor](img/17_asociacion_datos.png)

En la práctica la asociación de datos **no** se conoce: hay que averiguarla. El proceso tiene tres pasos:

1. **Buscar correspondencias candidatas:** con descriptores, *scan matching* o reconocimiento de lugares. Pueden enlazar observaciones de landmarks o lugares revisitados. En esta fase **son solo hipótesis**.
2. **Verificar el candidato:** estimar la pose relativa que implicaría la correspondencia y **comprobar su consistencia geométrica** con los datos del sensor. Se rechazan las correspondencias **ambiguas o inconsistentes**.
3. **Añadir el factor de cierre de bucle:** una revisita validada crea una **restricción no local** que ayuda a corregir la deriva acumulada globalmente. **Solo deben entrar en el grafo las correspondencias verificadas.**

**La asociación de datos propone correspondencias; la detección de cierres de bucle las verifica antes de añadirlas al grafo.**

### 5.2. Restricciones erróneas (*outliers*)

![Un cierre de bucle falso deforma todo el mapa](img/18_outliers.png)

**Un solo cierre de bucle falso puede deformar el mapa:** introduce una restricción inconsistente y, si se confía demasiado en ella, retuerce la trayectoria y el mapa optimizados. **Un optimizador matemáticamente correcto puede producir un mapa equivocado si las restricciones están mal.**

Para manejarlo se **valida, se reduce el peso o se rechaza**:

- **Validación en el front-end** (comprobaciones geométricas y de apariencia).
- **Costes robustos en el back-end** (5.3).

Las dos cosas trabajan juntas: el objetivo es un mapa consistente **aunque las medidas sean imperfectas**.

### 5.3. Funciones de pérdida robustas

![Mínimos cuadrados frente a la pérdida de Huber](img/19_huber.png)

En vez de sumar los residuos al cuadrado, se pasan por una función $\rho$:

$$E = \sum_{(i,j) \in \mathcal{E}} \rho\big(\lVert \mathbf{r}_{ij} \rVert_{\Omega_{ij}}\big), \qquad d = \lVert \mathbf{r}_{ij} \rVert_{\Omega_{ij}} = \sqrt{\mathbf{r}_{ij}^T\Omega_{ij}\mathbf{r}_{ij}}\;\;\text{(magnitud del residuo ponderado)}$$

| Pérdida | Fórmula | Comportamiento |
|---|---|---|
| **Mínimos cuadrados** | $\rho_{LS}(d) = d^2$ | Cuadrática siempre: un residuo enorme (un outlier) **domina** el coste |
| **Huber** | $\rho_{\text{Huber}}(d) = d^2$ si $d \le \delta$; $\;2\delta d - \delta^2$ si $d > \delta$ | Cuadrática para residuos pequeños; **crece de forma lineal** para los grandes |

**Por qué funciona:** las dos pérdidas son iguales para residuos pequeños ($d \le \delta$). Para residuos grandes, Huber crece más despacio, así que **un outlier tira menos de la solución**: se **reduce la influencia de los outliers**. Las funciones de pérdida robustas hacen que la optimización del grafo de poses sea más robusta frente a outliers y medidas incorrectas.

---

## 6. Resumen: EKF-SLAM frente a SLAM con grafos

![EKF-SLAM (filtrado) frente a Graph-SLAM (optimización)](img/20_ekf_vs_grafo.png)

| | **EKF-SLAM (filtrado)** | **SLAM con grafos (optimización)** |
|---|---|---|
| Estado | Pose **actual** $\mathbf{x}_k$ + landmarks $\{\mathbf{m}_i\}$ | **Todas las poses** $\{\mathbf{x}_i\}$ (y, opcionalmente, landmarks) |
| Problema | Online SLAM | Full SLAM |
| Estimación | **Recursiva** (EKF) | **Optimización no lineal** (mínimos cuadrados, Gauss-Newton) |
| Estructura | Covarianza **densa** (con correlaciones cruzadas) | **Grafo de factores disperso**: escala a problemas grandes |
| Linealización | Una vez por paso; los errores se acumulan | Se re-linealiza en cada iteración |
| Ventaja | Sencillo con pocos landmarks | Escala mejor y puede corregir toda la trayectoria |

**Los dos métodos estiman la trayectoria del robot y el mapa**, pero el EKF-SLAM usa filtrado recursivo con una covarianza densa, mientras que el SLAM con grafos usa optimización dispersa y **escala mejor**.

**El proceso completo de un SLAM práctico:** medidas de los sensores (cámara, LiDAR, IMU, odometría) → **front-end** (tracking, matching, detección de cierres de bucle) → **grafo de factores** (variables + restricciones) → **back-end** (mínimos cuadrados ponderados, estimación robusta) → trayectoria y mapa **globalmente consistentes**. Las poses corregidas se usan para construir o actualizar el mapa (por ejemplo, una rejilla de ocupación con el log odds de L6).

---

## 7. Las cinco ideas de las diapositivas de cierre

| Idea | Qué dice |
|---|---|
| **Estimación conjunta** | Las poses del robot y el mapa son incógnitas **acopladas** |
| **Cierre de bucle** | Re-observar un lugar conocido añade información no local que **reduce la deriva** |
| **Grafos de factores** | Las medidas se convierten en restricciones probabilísticas **locales** entre variables |
| **Optimización** | Mínimos cuadrados ponderados con métodos iterativos encuentran la configuración más consistente |
| **SLAM práctico** | Son esenciales una **asociación de datos fiable**, **costes robustos** y **resolvedores eficientes** |

---

## 8. Glosario rápido

| Término | Significado |
|---|---|
| Deriva (*drift*) | Error que acumula la odometría con el tiempo |
| Restricción (*constraint*), factor, arco | Lo que dice una medida sobre la relación entre unas pocas variables |
| Residuo | Medida − predicción con las variables actuales |
| Matriz de información $\Omega$ | Inversa de la covarianza: la confianza en una medida |
| Restricción no local | La que une poses no consecutivas (cierre de bucle) |
| *Gauge freedom* | Libertad de mover todo el grafo sin cambiar el coste; se elimina fijando $\mathbf{x}_0$ |
| Marginalizar un landmark | Eliminarlo del problema conservando su información como restricciones entre poses |
| Hessiana dispersa | $J^T\Omega J$ con casi todo ceros: cada factor toca pocas variables |

---

## 9. Ideas clave

1. **SLAM** = estimar a la vez la pose y el mapa; los dos están **acoplados**.
2. **Full SLAM** estima **toda la trayectoria** y el mapa; **Online SLAM**, solo la **pose actual** y el mapa.
3. **Front-end** construye restricciones (asociación de datos, scan matching, reconocimiento de lugares); **back-end** las optimiza.
4. **Cierre de bucle:** re-observar un lugar o landmark conocido. Añade una restricción **no local**, **reduce la deriva y la incertidumbre**. No exige volver a la misma pose.
5. **EKF-SLAM:** estado $[\mathbf{x}, \mathbf{m}_1, \ldots, \mathbf{m}_L]$ de dimensión $3 + 2L$; la **predicción solo mueve la pose** y aumenta la incertidumbre; la **corrección actualiza pose y mapa** y la reduce; un landmark nuevo **amplía** el estado. Las **correlaciones cruzadas** permiten que un landmark mejore todo.
6. **Limitaciones del EKF-SLAM:** covarianza densa, coste que crece con el mapa, errores de linealización, mala escalabilidad.
7. **Graph-SLAM:** nodos = poses (y landmarks), arcos = restricciones; se minimiza $\sum \mathbf{r}^T\Omega\,\mathbf{r}$ con **Gauss-Newton**; $\Omega = \Sigma^{-1}$; se fija $\mathbf{x}_0$.
8. **Pose GraphSLAM** optimiza **solo las poses**; los landmarks se convierten en restricciones de pose relativa.
9. **Outliers:** un cierre de bucle falso deforma el mapa; se combate con **validación** y **pérdidas robustas** (Huber).

---

## 10. Trampas típicas del test

| Afirmación | ¿Correcta? | Por qué |
|---|---|---|
| «En Full SLAM se estima el mapa y la pose actual» | **No** | Eso es Online SLAM. Full SLAM estima toda la trayectoria |
| «En cada paso del EKF-SLAM solo se actualiza o el mapa o la pose» | **No** | La corrección actualiza los dos a la vez |
| «En Full SLAM el número de landmarks es fijo» | **No** | El mapa crece al descubrir landmarks nuevos |
| «La predicción del EKF-SLAM mueve los landmarks» | **No** | Solo cambia la pose; el mapa es estático |
| «El cierre de bucle ocurre cuando la pose coincide con una previa» | **No** | Basta con reconocer un lugar o landmark ya visto |
| «El cierre de bucle aumenta la incertidumbre de las marcas re-observadas» | **No** | La reduce |
| «La incertidumbre nunca puede decrecer en EKF-SLAM» | **No** | Decrece en cada corrección, sobre todo al cerrar un bucle |
| «El jacobiano de una marca con un sensor range-only es $1 \times (3+2M)$, con $M$ las marcas observadas» | **No** | Es $1 \times (3+2L)$, con $L$ las marcas **del estado** |
| «$\Sigma_{xm}$ es de dimensión 3 × nº de marcas» | **No** | Es $3 \times 2L$: dos columnas por marca |
| «Pose GraphSLAM incluye los landmarks como variables» | **No** | Solo las poses |
| «Pose GraphSLAM solo usa odometría» | **No** | Usa odometría y restricciones de pose relativa (scans, cierres de bucle) |
| «El grafo de factores sustituye a los mínimos cuadrados» | **No** | Organiza el mismo objetivo como factores locales |
| «Un optimizador correcto siempre da un mapa correcto» | **No** | Si entra una restricción falsa, el mapa sale deformado |
| «El EKF-SLAM escala mejor que el SLAM con grafos» | **No** | Al revés: la covarianza densa no escala; el grafo es disperso |

**Sobre la covarianza al añadir un landmark.** Una pregunta de la autoevaluación del campus daba como correcta: «$\Sigma_{xm}^T$ es cero en las filas de las marcas observadas por primera vez». Corresponde a añadir el landmark nuevo como en el EKF de mapping de L6, con un bloque diagonal $\begin{bmatrix}\Sigma & 0 \\ 0 & Q_{\text{new}}\end{bmatrix}$, sin correlación inicial con la pose. En un EKF-SLAM completo (Thrun), el landmark nuevo ya nace correlacionado con la pose desde la que se vio. Para el examen, quédate con la respuesta del campus.
