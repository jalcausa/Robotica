---
title: "L8 — Planificación del movimiento (Motion planning)"
author: "Resumen completo de las diapositivas (versión v2)"
date: "10 de diciembre de 2026"
lang: es-ES
---

# L8 — Planificación del movimiento (Motion planning)

> **Notación usada en estos apuntes:** $\mathbf{q} = [x, y, \theta]^T$ es una **configuración** (pose) del robot; $\mathbf{q}_{\text{start}}$ y $\mathbf{q}_{\text{goal}}$, la inicial y la de destino. $\mathcal{W}$ es el espacio de trabajo (*workspace*), $\mathcal{C}$ el espacio de configuraciones, $\mathcal{C}_{\text{free}}$ la parte libre y $\mathcal{C}_{\text{obs}}$ la ocupada. $(v, \omega)$ son las velocidades lineal y angular que se mandan al robot. $p$ es la posición del robot cuando se le trata como un punto (campos potenciales).

> **Cómo estudiar este tema para el examen:** es el tema más **descriptivo** del parcial. Las preguntas de otros años son de este tipo: de qué depende el C-space, qué entra y qué sale de la navegación global y de la local, qué hace un algoritmo reactivo, cómo funcionan los campos potenciales y por qué se atascan, qué diferencia hay entre un grafo de visibilidad y un diagrama de Voronoi, qué hace cada fase de un PRM… Las fórmulas que conviene saber **leer** son $f(n) = g(n) + h(n)$ del A\*, las fuerzas de los campos potenciales ($F = -\nabla U$) y $V_r = V_s \cap V_a \cap V_d$ del DWA. Al final tienes las **ideas clave** (sección 7) y las **trampas típicas del test** (sección 8).

> **Ruta de estudio recomendada:** lee en orden: primero qué es planificar (1), luego dónde se planifica (el C-space, 2), cómo se busca un camino global (3 y 4) y cómo se sigue localmente (5). Después practica con el [test de L8](../../../web/parcial3/index.html?lesson=L8#filters).

---

## Contenidos de la lección

1. **Introducción:** planificación de caminos, de trayectorias y control del movimiento; el problema y la arquitectura.
2. **Espacio de trabajo y espacio de configuraciones (C-space).**
3. **Planificación global: representaciones del espacio de búsqueda:**
   - Basadas en geometría: grafo de visibilidad y diagrama de Voronoi.
   - Basadas en rejilla: descomposición en celdas.
   - Basadas en muestreo: mapas de carreteras probabilísticos (PRM).
4. **Planificación global: búsqueda del camino óptimo (A\*).**
5. **Planificación local y navegación reactiva:** campos potenciales, *trajectory rollout* y *Dynamic Window Approach* (DWA).
6. **Conclusiones.**

---

## 1. Introducción

### 1.1. Qué falta

Con L6 y L7 el robot ya tiene un **mapa** y sabe **estimar su pose**. ¿Qué le falta?

- **Cómo llegar a un destino** → **planificación y navegación** (este tema).
- **Cómo integrar y gestionar todas las funciones del robot** (el software) → la **arquitectura de control** (L2).

### 1.2. Camino, trayectoria y control

![Path planning, trajectory planning y motion control](img/01_path_vs_trajectory.png)

**Objetivo de la planificación del movimiento:** determinar un movimiento **libre de colisiones** y **factible** para llegar al destino. Se divide en dos niveles, más el control que lo ejecuta:

| | **Planificación de caminos** (*path planning*) | **Planificación de trayectorias** (*trajectory planning*) | **Control del movimiento** (*motion control*) |
|---|---|---|---|
| Pregunta | **¿Por dónde?** | **¿Por dónde y cuándo?** | **¿Cómo lo ejecuto?** |
| Resultado | Una ruta **geométrica**, sin tiempos | Un movimiento **con tiempos**, que respeta las restricciones cinemáticas y dinámicas | Comandos que siguen el camino o la trayectoria usando realimentación |
| Forma | Camino $\mathbf{q}(s)$, $s \in [0, 1]$ | Trayectoria $\mathbf{q}(t)$, $t \in [0, T]$ | Control $\mathbf{u}(t) = [v(t), \omega(t)]^T$ |

La diferencia clave entre camino y trayectoria: el **camino** se parametriza con un parámetro geométrico $s$ (qué fracción del recorrido llevas); la **trayectoria**, con el **tiempo** $t$ (dónde debes estar en cada instante).

### 1.3. El problema de planificación

| | Qué es |
|---|---|
| **Datos: espacio de trabajo** (*workspace*) | La **geometría del mundo** y las configuraciones de **inicio y destino** |
| **Datos: modelo del robot** | La **geometría y la cinemática** del robot |
| **Resultado** | Un camino al destino **libre de colisiones**, **factible** y compatible con la geometría y la cinemática del robot |

### 1.4. La arquitectura de navegación

El sistema de navegación encadena tres bloques en **lazo cerrado**:

| Bloque | Qué hace | Entrada → salida |
|---|---|---|
| **Planificación del movimiento** (global / local) | Calcula un movimiento sin colisiones y factible | Tarea ($\mathbf{q}_{\text{start}}, \mathbf{q}_{\text{goal}}$) y entorno (mapa, obstáculos) → camino $\mathbf{q}(s)$ o trayectoria $\mathbf{q}_d(t)$ |
| **Control del movimiento** (seguimiento) | Genera los comandos para seguir lo planificado | $\mathbf{q}_d(t)$ → $\mathbf{u}(t) = [v(t), \omega(t)]^T$ |
| **Robot** | Ejecuta los comandos y **devuelve su estado actual** $\mathbf{q}(t)$ (odometría o localización) | $\mathbf{u}(t)$ → $\mathbf{q}(t)$ |

Dentro de la planificación hay dos niveles:

![Arquitectura de planificación: planificador global, planificador local y robot](img/02_arquitectura.png)

| | **Planificador global** | **Planificador local / controlador** |
|---|---|---|
| Qué hace | Calcula un camino **largo**, hasta el destino, sobre el **mapa global** | **Sigue el camino global** esquivando obstáculos cercanos y respetando las restricciones de movimiento |
| Entrada | **Mapa global**, pose de destino, pose estimada | Camino global, **mapa local o datos de los sensores** |
| Salida | Camino global | **Comandos $(v, \omega)$** |
| Frecuencia | **Baja** (se ejecuta pocas veces; se **replanifica si el camino se bloquea**) | **Alta** (en cada ciclo de control) |

Esta tabla salió en la autoevaluación del campus: **entrada mapa** y **baja frecuencia** → navegación **global**; **entrada observación** y **alta frecuencia** → navegación **local**.

---

## 2. El espacio de configuraciones (C-space)

### 2.1. Por qué no basta con el espacio de trabajo

El **espacio de trabajo** (*workspace*) del robot tiene dos partes:

- **Obstáculos:** el espacio ocupado del mundo. El robot no puede tener ahí su destino ni atravesarlos.
- **Espacio libre:** el espacio sin obstáculos. Un robot **considerado como un punto** podría pasar por cualquier sitio de él.

**Pero el robot no es un punto.** Un pasillo que deja pasar a un punto puede ser demasiado estrecho para el robot real. Comprobar colisiones con la forma del robot en cada punto del camino es incómodo; la solución es cambiar de espacio.

### 2.2. Definición

- **Espacio de configuraciones** $\mathcal{C}$: el conjunto de **todas las poses posibles** $\mathbf{q}$ del robot.
- **C-space libre** $\mathcal{C}_{\text{free}}$: el conjunto de poses **sin colisión**. Lo determinan **la geometría del robot y los obstáculos del espacio de trabajo**.

En el C-space **el robot es un punto**, y los obstáculos se «engordan» para compensar (se convierten en **C-obstáculos**). Así, planificar se reduce a buscar un camino de un punto entre $\mathcal{C}_{\text{free}}$.

**De qué depende el C-space:** de **la forma del robot** (y de los obstáculos). No depende del tipo de sensor ni de la velocidad del robot. La cinemática (diferencial, tipo coche…) no cambia el C-space, sino **qué caminos dentro de él son factibles** (2.4).

### 2.3. Robot puntual y robot circular

| Robot | C-space |
|---|---|
| **Punto** (holonómico, que «vuela» libre) | $\mathcal{C} = \mathcal{W}$: el C-space es el propio espacio de trabajo |
| **Circular** | Se **expanden los obstáculos con el radio del robot** y el robot se reduce a un punto. **La orientación no importa** (un círculo girado es el mismo círculo), así que el C-space es 2D $(x, y)$ |

![Robot circular: expandir los obstáculos con su radio y tratarlo como un punto](img/03_cspace_circular.png)

En el ejemplo de las diapositivas, al engordar los obstáculos se ve que un hueco que parecía libre **no lo es**, y queda un único camino posible.

### 2.4. Libre de colisiones no significa factible

![Un camino sin colisiones en el C-space que el robot no puede seguir](img/04_no_holonomo.png)

**Un camino geométrico libre de colisiones en el C-space no es necesariamente cinemáticamente factible.** Un robot diferencial o tipo coche tiene restricciones **no holonómicas** (no puede moverse de lado): un camino que exige girar en el sitio o desplazarse lateralmente puede no ser ejecutable, aunque no choque con nada.

### 2.5. Robot poligonal: la suma de Minkowski

![Suma de Minkowski: el obstáculo expandido con la forma del robot](img/05_minkowski.png)

Si el robot tiene forma de polígono, los obstáculos se expanden **con la forma del robot**. Esa expansión de una figura plana por otra es la **suma de Minkowski** $P \oplus R$ (también llamada **dilatación**): se desliza el robot alrededor del obstáculo y se marca todo lo que barre su punto de referencia.

**El problema: depende de la orientación.** Un rectángulo girado 45° barre una forma distinta que uno a 0°. Hay **tantas formas del C-obstáculo como orientaciones**.

**Primera idea: el peor caso.** Expandir el obstáculo con el robot **en todas las orientaciones posibles a la vez** (la unión de todas las expansiones) y luego tratar el robot como un punto. **Problema: es demasiado conservador.** Si el robot controla su orientación, puede haber un camino libre (girándose para pasar por un hueco estrecho) que en el peor caso aparece bloqueado.

**La solución: un C-space 3D.** Se añade la **orientación** a la posición, $\mathbf{q} = (x, y, \theta)$. Cada «rebanada» de altura $\theta$ contiene el C-obstáculo para esa orientación concreta. Los obstáculos se convierten en **C-obstáculos** cuya forma depende de la orientación, y **el robot vuelve a ser un punto** que se mueve en 3D.

![C-space 3D: cada orientación tiene su C-obstáculo](img/06_cspace_3d.png)

---

## 3. Planificación global: el espacio de búsqueda

### 3.1. El proceso típico

![Representación del espacio de búsqueda, búsqueda del camino y refinamiento](img/07_pipeline.png)

| Paso | Qué hace | Ejemplos |
|---|---|---|
| 1. **Representar el espacio de búsqueda** | Modelar el espacio libre $\mathcal{C}_{\text{free}}$ de forma que se pueda buscar en él (casi siempre, como un **grafo**) | Rejillas, grafos de visibilidad, Voronoi, PRM, *state lattices* |
| 2. **Buscar el camino** | Encontrar un camino (discreto) de $\mathbf{q}_{\text{start}}$ a $\mathbf{q}_{\text{goal}}$ en esa representación | Búsqueda en anchura (BFS), Dijkstra, **A\*** |
| 3. **Refinar el camino** | Mejorarlo para poder ejecutarlo | Suavizado, factibilidad cinemática, generación de trayectoria (con tiempos) |

**Proceso de planificación:** representación → búsqueda → refinamiento (trayectoria ejecutable).

### 3.2. Tres formas de representar el espacio

![Basadas en geometría, en rejilla y en muestreo](img/08_tres_representaciones.png)

| Familia | Idea | Ejemplos |
|---|---|---|
| **Basadas en geometría** | **Aprovechar la geometría de los obstáculos** (sus vértices, sus bordes) | **Grafos de visibilidad**, **diagramas de Voronoi**, descomposición exacta en celdas |
| **Basadas en rejilla** | **Discretizar** el espacio de búsqueda | **Rejillas de ocupación**, rejillas adaptativas, *state lattices* |
| **Basadas en muestreo** | **Explorar configuraciones muestreadas** | **PRM**, RRT, RRT\* |

### 3.3. Grafo de visibilidad (geometría)

![Grafo de visibilidad y el camino más corto](img/09_visibilidad.png)

**Algoritmo:**

1. Los obstáculos se representan con **polígonos**.
2. Los **vértices de los polígonos** (más el inicio y el destino) son los **nodos** del grafo.
3. Se unen los vértices que **se ven** entre sí (el segmento que los une no atraviesa ningún obstáculo) → **grafo de visibilidad**.

**Propiedad:** el camino más corto entre dos puntos rodeando polígonos siempre pasa por sus vértices, así que el grafo de visibilidad contiene **el camino más corto**. **Inconveniente:** ese camino **roza los obstáculos** (va de esquina a esquina). En la práctica se combina con un C-space (obstáculos engordados) para no chocar.

### 3.4. Diagrama de Voronoi generalizado (geometría)

![Diagrama de Voronoi: aristas a igual distancia de los obstáculos](img/10_voronoi.png)

El **diagrama de Voronoi** es la partición del espacio en **celdas de Voronoi**: polígonos cuyas **aristas están a igual distancia** de los dos puntos más cercanos.

- Para construirlo se usan **puntos del borde de los obstáculos**.
- Los **nodos** del grafo son los **vértices** de las celdas de Voronoi.
- Las **aristas** del grafo son las **aristas** del diagrama.
- **Navegar por esas aristas mantiene la máxima distancia a los obstáculos.**

**Visibilidad frente a Voronoi** (comparación típica):

| | Grafo de visibilidad | Diagrama de Voronoi |
|---|---|---|
| Camino | **El más corto** | Más largo |
| Distancia a los obstáculos | **Mínima** (los roza) | **Máxima** (va por el medio) |
| Uso | Cuando importa la longitud | Cuando importa la **seguridad** |

### 3.5. Descomposición en celdas (rejilla)

![Descomposición en celdas con el mapa de distancias al destino](img/11_descomposicion_celdas.png)

**Algoritmo:**

1. **Dividir el espacio** en regiones simples y conectadas llamadas **celdas**.
2. Determinar qué celdas son **adyacentes** y construir un **grafo de conectividad**, **empezando por el destino**. Cada celda guarda su distancia al destino: es el **mapa de distancias** (*distance cell map*). El destino vale 0, sus vecinas 1, las vecinas de estas 2, y así sucesivamente.
3. **Buscar el camino mínimo** en el grafo: desde el inicio, ir siempre a una celda vecina con **menor** distancia hasta llegar a 0.

**Cómo se convierte una rejilla en un grafo:** **cada celda es un nodo** y las **aristas unen celdas adyacentes**. **Las celdas de obstáculo no tienen aristas.**

![Descomposición exacta, aproximada y adaptativa](img/12_tipos_descomposicion.png)

| Descomposición | Idea |
|---|---|
| **Exacta** | Las celdas siguen exactamente los bordes de los obstáculos (trapecios, por ejemplo) |
| **Aproximada** | Una rejilla regular, por ejemplo **una rejilla de ocupación** (L6). Una celda parcialmente ocupada se marca como ocupada |
| **Adaptativa** | Celdas grandes donde todo está libre y celdas pequeñas cerca de los obstáculos (como un *quadtree*). Ahorra memoria |

### 3.6. Mapas de carreteras probabilísticos, PRM (muestreo)

**La idea de los métodos de muestreo:** elegir poses **válidas** del robot, fijas o aleatorias (los **hitos**, *milestones*), y unirlas según su **proximidad** para formar un camino navegable. Los hitos se pueden generar:

- **A mano** (una persona decide dónde van).
- Por **muestreo probabilístico** (PRM).
- Con **expansión de árboles aleatorios** (RRT, RRT\*), que no se ven en este curso.

**PRM** (*Probabilistic Road Map*): generar **poses aleatorias en el espacio libre** y **conectar** las que forman caminos cortos válidos. La solución depende de:

- **Cuántos nodos** ($n$) se generan.
- **Cuánta conectividad** ($k$) se quiere: normalmente los **$k$ vecinos más cercanos** o todos los vecinos a menos de cierta distancia.

**Tiene dos fases:**

![Fase de construcción del PRM](img/13_prm_construccion.png)

| Fase | Pasos | Cuándo |
|---|---|---|
| **Construcción** | 1. **Muestreo aleatorio:** configuraciones sin colisión en $\mathcal{C}_{\text{free}}$. 2. **Conectar nodos cercanos** con un planificador local y quedarse **solo con las aristas sin colisión** (las que cortan un obstáculo se descartan) | **Offline**, una vez. El mapa de carreteras sirve para **muchas consultas** |
| **Consulta** | 1. **Conectar el inicio y el destino** a nodos cercanos del mapa con conexiones locales sin colisión. 2. **Buscar un camino** en el grafo de $\mathbf{q}_{\text{start}}$ a $\mathbf{q}_{\text{goal}}$ (Dijkstra o A\*) | **Online**, para cada consulta concreta |

![Fase de consulta del PRM](img/14_prm_consulta.png)

**Por qué muestrear:** en espacios de muchas dimensiones (por ejemplo, un brazo robótico con 6 articulaciones) una rejilla tendría demasiadas celdas; unas cuantas muestras aleatorias bien conectadas cubren el espacio libre mucho más barato.

---

## 4. Planificación global: búsqueda del camino óptimo

### 4.1. El problema en un grafo

Sea cual sea la representación, al final se tiene un **grafo ponderado** $G = (V, E)$:

- $V$: conjunto de **nodos** (configuraciones).
- $E$: conjunto de **aristas** con coste $c(n_i, n_j) \geq 0$.

El **coste de un camino** $P = (n_0, n_1, \ldots, n_N)$ es la suma de los costes de sus aristas:

$$J(P) = \sum_{i=0}^{N-1} c(n_i, n_{i+1})$$

**Objetivo:** encontrar el camino de $n_s$ a $n_g$ con **mínimo coste acumulado** $J(P)$.

### 4.2. A\*

![Algoritmo A*: f = g + h](img/15_a_estrella.png)

**A\*** busca un camino entre dos nodos de un grafo que **minimiza una función de coste**. En cada paso expande el nodo con menor:

$$\boxed{f(n) = g(n) + h(n)}$$

| Término | Qué es |
|---|---|
| $n$ | Un nodo del grafo |
| $g(n)$ | **Coste acumulado** desde el inicio hasta $n$, por el mejor camino encontrado hasta ahora |
| $h(n)$ | **Heurística**: una estimación de lo que falta hasta el destino. Decide **el orden en que se visitan los nodos** |

**A\* = Dijkstra cuando $h(n) = 0$.** Sin heurística, A\* expande por coste acumulado puro, que es exactamente lo que hace Dijkstra. La heurística (por ejemplo, la distancia en línea recta al destino) **guía la búsqueda hacia el destino** y evita explorar nodos en la dirección contraria. Si la heurística no sobreestima nunca el coste real (es *admisible*), A\* sigue encontrando el camino óptimo.

**Ejemplo de la diapositiva (solo el primer paso).** Desde el inicio hay dos vecinos: $a$, con arista de coste 1,5 y $h(a) = 4$, y $d$, con arista de coste 2 y $h(d) = 4{,}5$.

- $f(a) = g(a) + h(a) = 1{,}5 + 4 = 5{,}5$
- $f(d) = g(d) + h(d) = 2 + 4{,}5 = 6{,}5$

Se expande primero **$a$**, porque tiene menor $f$: parece más prometedor teniendo en cuenta lo recorrido y lo que falta.

---

## 5. Planificación local y navegación reactiva

### 5.1. Global frente a local

**El planificador global da un camino al destino; la planificación local decide cómo seguirlo con seguridad**, reaccionando a los obstáculos cercanos (que pueden no estar en el mapa: personas, puertas, cajas) y respetando las restricciones de movimiento del robot.

![Navegación reactiva frente a planificación local predictiva](img/16_local_planning.png)

| | **Navegación reactiva** | **Planificación local predictiva** |
|---|---|---|
| Cómo decide | **Respuesta directa** a las observaciones actuales del sensor | Usa las observaciones actuales, a menudo con un **mapa local** (*costmap*) |
| Predicción | **Normalmente no predice** el movimiento futuro | **Predice y evalúa** movimientos candidatos |
| Mapa | **Normalmente no necesita mapa local** | Mapa local |
| Salida | Comandos de velocidad | **El mejor comando de movimiento factible** |
| Método del tema | **Campos potenciales** | ***Trajectory rollout*** y **DWA** |

**Qué hay que saber de un algoritmo reactivo** (pregunta del campus): su salida son **comandos de movimiento** a las ruedas (o velocidades del robot), **no** poses absolutas; **no necesita el mapa** del entorno; y el **campo de visión del sensor sí le afecta**, porque solo reacciona a lo que ve.

### 5.2. Campos potenciales (reactivo)

**La idea:**

- Se define una **función de potencial (energía)** sobre el espacio libre, con un **mínimo global en el destino** y **máximos en los obstáculos**.
- Un **robot puntual** (sin geometría ni orientación) se mueve hacia configuraciones de **menor energía**, como **una pelota rodando cuesta abajo**.
- Para navegar, el robot aplica una **fuerza proporcional a menos el gradiente** del campo de potencial, que se convierte en un vector de velocidad.

**Algoritmo:**

1. **A partir de la observación (sin mapa)**, se genera la función de potencial $U(p) = U_{att}(p) + U_{rep}(p)$, donde $p$ es la posición del robot.
2. **Campo de fuerzas:** hay un vector de fuerza en cada posición 2D:
$$F(p) = -k\nabla U(p) = -k\begin{bmatrix} \partial U/\partial x \\ \partial U/\partial y \end{bmatrix} = -k\nabla U_{att}(p) - k\nabla U_{rep}(p)$$
3. Se fija la **velocidad del robot $(v_x, v_y)$ proporcional a la fuerza** resultante (el robot se trata como un punto que vuela libre).
4. Se transforma la velocidad $(v_x, v_y)$ en **velocidades de las ruedas** $(v_r, v_l)$. Aquí se tiene en cuenta la **restricción no holonómica**.

**Potencial atractivo:** una función cuadrática de la distancia euclídea al destino.

$$U_{att}(p) = \tfrac{1}{2}k_{att}\, d_{goal}^2(p), \quad d_{goal}^2(p) = \lVert p - p_{goal} \rVert^2 \qquad\Longrightarrow\qquad F_{att}(p) = -\nabla U_{att}(p) = -k_{att}(p - p_{goal})$$

La fuerza atractiva **apunta al destino** y es **proporcional a la distancia**: tira fuerte cuando el robot está lejos y se anula en el destino (converge linealmente hacia $p_{goal}$, el mínimo de $U_{att}$).

**Potencial repulsivo:** crea una **barrera** alrededor de los obstáculos. **Tiende a infinito** cuando $p$ se acerca al obstáculo (es inversamente proporcional a la distancia $d(p)$) y **no influye** si el obstáculo está lejos ($d(p) > d_0$):

$$U_{rep}(p) = \begin{cases} \tfrac{1}{2}k_{rep}\left(\dfrac{1}{d(p)} - \dfrac{1}{d_0}\right)^2 & d(p) \le d_0 \\ 0 & d(p) > d_0 \end{cases} \qquad F_{rep}(p) = \begin{cases} k_{rep}\left(\dfrac{1}{d(p)} - \dfrac{1}{d_0}\right)\dfrac{1}{d^2(p)}\dfrac{p - p_{obj}}{d(p)} & d(p) \le d_0 \\ 0 & d(p) > d_0 \end{cases}$$

$d(p)$ es la distancia al obstáculo (por ejemplo, **cada distancia del escáner láser**). El último factor, $\frac{p - p_{obj}}{d(p)}$, es un vector unitario que **aleja** del obstáculo.

**Con un escáner láser:** cada haz $i$ con distancia $r_i$ aporta una fuerza repulsiva $f_i$ (si $r_i < r_{max}$), y se suman:

$$F_{rep} = k_{rep}\sum_i f_i, \qquad F_{att} = -k_{att}\,\Delta_{goal}, \;\;\Delta_{goal} = p - p_{goal}, \qquad \boxed{F_{total} = F_{att} + F_{rep}}$$

![Campos potenciales con un escáner láser](img/17_campos_laser.png)

### 5.3. Limitaciones de los campos potenciales

![Robot puntual, mínimos locales y oscilaciones](img/18_limitaciones_campos.png)

| Limitación | Qué pasa |
|---|---|
| **1. Suponer un robot puntual** | La formulación básica trata el robot como un punto que vuela libre e **ignora su forma** (*footprint*) **y sus restricciones cinemáticas** (un robot diferencial no puede moverse de lado) |
| **2. Mínimos locales** | Las fuerzas atractiva y repulsiva **se cancelan** antes de llegar al destino: $F = 0$ y el robot **se queda atrapado**. Ejemplo típico: un obstáculo en forma de U entre el robot y el destino |
| **3. Oscilaciones en pasillos estrechos** | El robot **oscila** entre los dos obstáculos cercanos (las repulsiones lo empujan de una pared a la otra) en vez de avanzar suavemente |

Por eso es **falso** que «la suma de los campos atractivo y repulsivo nunca puede ser cero»: es justo el problema de los mínimos locales. Y el campo atractivo lo genera **el destino**, no el espacio libre.

### 5.4. *Trajectory rollout* (predictivo)

![Trajectory rollout: propagar comandos candidatos y elegir el mejor](img/19_trajectory_rollout.png)

**Prueba distintos movimientos (predictivos) del robot y se queda con el mejor.** Cada comando candidato $(v, \omega)$ se propaga con el **modelo de movimiento determinista** (el modelo de velocidad de L3):

$$x(t) = x_0 + \frac{v}{\omega}\left[\sin(\theta_0 + \omega t) - \sin\theta_0\right], \quad y(t) = y_0 + \frac{v}{\omega}\left[\cos\theta_0 - \cos(\theta_0 + \omega t)\right], \quad \theta(t) = \theta_0 + \omega t$$

- **Horizonte deslizante** (*receding horizon*): se **predice** el movimiento sobre un horizonte (por ejemplo, $\Delta t = 2$ s), pero el comando elegido **solo se ejecuta hasta el siguiente ciclo** de planificación (por ejemplo, 0,1 s). Después se vuelve a planificar con información nueva.
- **Evaluación de las trayectorias:** cada candidata se puntúa según la **cercanía al destino**, el **seguimiento del camino** global, la **distancia a los obstáculos**…

### 5.5. *Dynamic Window Approach*, DWA (predictivo)

![DWA: el espacio de velocidades y el ciclo de control](img/20_dwa.png)

**Idea clave:** en cada ciclo de control se evalúan comandos candidatos $(v, \omega)$ **solo dentro del conjunto de velocidades factibles**:

$$\boxed{V_r = V_s \cap V_a \cap V_d}$$

| Conjunto | Qué contiene |
|---|---|
| $V_s$ | Velocidades **permitidas** por los límites del robot |
| $V_a$ | Velocidades **seguras**: desde ellas el robot puede **frenar antes de chocar** (restricción de frenado) |
| $V_d$ | **Ventana dinámica**: velocidades **alcanzables** desde la velocidad actual $(v_0, \omega_0)$ en un periodo de control (por los límites de **aceleración**) |
| $V_r$ | **Región de búsqueda**: la intersección de las tres |

Se elige el mejor comando con una puntuación que equilibra **tres objetivos**:

$$G(v, \omega) = \alpha\, G_h + \beta\, G_c + \gamma\, G_v$$

| Término | Objetivo | Ejemplo |
|---|---|---|
| $G_h$ (*heading*) | **Orientación** hacia el destino | $G_h = \cos(\theta_g - \theta_{pred})$ |
| $G_c$ (*clearance*) | **Distancia** al obstáculo más cercano a lo largo de la trayectoria predicha | $G_c = \min_t d_{obs}(t)$ |
| $G_v$ (*velocity*) | Preferencia por **ir más rápido** (progresar) | $G_v = \lvert v \rvert$ o $v/v_{max}$ |

**Ciclo de control:** 1) construir $V_r$; 2) muestrear comandos dentro de $V_r$ (por ejemplo, una rejilla en el plano $v$-$\omega$); 3) para cada candidato, predecir la trayectoria corta y calcular su puntuación; 4) elegir $(v^*, \omega^*) = \arg\max G(v_i, \omega_i)$. **Se replanifica en cada ciclo.**

**DWA frente a *trajectory rollout*:** los dos predicen y puntúan trayectorias. DWA **busca en el espacio de velocidades** y restringe los candidatos a los **alcanzables** con la aceleración del robot y a los que permiten **frenar a tiempo**.

---

## 6. Conclusiones

![Resumen: C-space, planificación global y planificación local](img/21_conclusiones.png)

| Bloque | Lo esencial |
|---|---|
| **C-space** | Representar los movimientos en el C-space $\mathcal{C}$ (pose $\mathbf{q} = [x, y, \theta]^T$). $\mathcal{C}_{\text{free}}$ tiene en cuenta la **forma y la orientación** del robot. **Sin colisiones ≠ cinemáticamente factible** |
| **Planificación global** | Camino sin colisiones de inicio a destino. Representaciones: **geometría** (visibilidad, Voronoi), **rejilla** (descomposición en celdas), **muestreo** (PRM). Búsqueda en grafo: **Dijkstra, A\***. Refinamiento opcional (suavizado) |
| **Planificación local** | Movimiento seguro y factible con las observaciones actuales (local y reactivo). **Reactivo:** campos potenciales (sencillo y eficiente, pero con mínimos locales y la limitación del robot puntual). **Predictivo:** *trajectory rollout* y **DWA** (búsqueda en una ventana dinámica de velocidades alcanzables y frenado seguro) |

**El lazo de navegación:** mapa + pose estimada + destino → **planificador global** → camino global → **planificador local / controlador** → $(v, \omega)$ → **robot** → localización y observaciones de los sensores realimentan los dos planificadores (se replanifica si hace falta).

**Idea principal: planificar globalmente, adaptarse localmente y ejecutar con realimentación.**

---

## 7. Ideas clave

1. **Camino** = $\mathbf{q}(s)$, solo geometría (¿por dónde?). **Trayectoria** = $\mathbf{q}(t)$, con tiempos (¿por dónde y cuándo?). **Control** = $\mathbf{u}(t) = [v, \omega]^T$ (¿cómo lo ejecuto?).
2. **Global:** entrada el **mapa**, baja frecuencia, da el camino. **Local:** entrada las **observaciones**, alta frecuencia, da los comandos $(v, \omega)$.
3. **C-space:** todas las poses del robot; en él el robot es un punto y los obstáculos se engordan. Depende de la **forma** del robot. Robot circular → 2D (la orientación no importa). Robot poligonal → **3D** $(x, y, \theta)$, con la suma de Minkowski para cada orientación.
4. **Sin colisiones no es factible:** las restricciones no holonómicas pueden impedir seguir un camino.
5. **Visibilidad:** vértices de los polígonos; camino **más corto**, pero roza los obstáculos. **Voronoi:** aristas equidistantes; **máxima distancia** a los obstáculos.
6. **Descomposición en celdas:** celdas = nodos, adyacencias = aristas, obstáculos sin aristas; mapa de distancias desde el destino. Exacta, aproximada (rejilla de ocupación) o adaptativa.
7. **PRM:** construcción **offline** (muestrear en $\mathcal{C}_{\text{free}}$ y conectar con aristas sin colisión) y consulta **online** (conectar inicio y destino y buscar con Dijkstra o A\*). Depende de $n$ y $k$.
8. **A\*:** $f = g + h$. $g$ = coste acumulado; $h$ = heurística. **Con $h = 0$ es Dijkstra.**
9. **Campos potenciales:** $F = -\nabla U$; atractivo cuadrático (fuerza lineal hacia el destino), repulsivo que crece al acercarse y es 0 más allá de $d_0$. Reactivo y **sin mapa**. Problemas: **robot puntual, mínimos locales ($F = 0$) y oscilaciones**.
10. ***Trajectory rollout*:** simular comandos $(v, \omega)$ con el modelo de velocidad, puntuar y ejecutar solo un ciclo (horizonte deslizante).
11. **DWA:** $V_r = V_s \cap V_a \cap V_d$ (permitidas, que pueden frenar, alcanzables); $G = \alpha G_h + \beta G_c + \gamma G_v$.

---

## 8. Trampas típicas del test

| Afirmación | ¿Correcta? | Por qué |
|---|---|---|
| «El C-space depende del tipo de sensor del robot» | **No** | Depende de la **forma** del robot (y de los obstáculos) |
| «El C-space depende de la velocidad del robot» | **No** | La velocidad no cambia qué poses chocan |
| «Para un robot circular el C-space es 3D» | **No** | Es 2D: la orientación no cambia su forma |
| «Un camino libre de colisiones en el C-space siempre es ejecutable» | **No** | Puede violar las restricciones no holonómicas |
| «Expandir con el robot en todas las orientaciones es la mejor solución» | **No** | Es demasiado conservador; la solución es el C-space 3D |
| «La navegación local tiene como entrada el mapa y se ejecuta a baja frecuencia» | **No** | Eso es la global. La local usa observaciones y alta frecuencia |
| «Un algoritmo reactivo necesita el mapa del entorno» | **No** | Reacciona a las observaciones actuales |
| «La salida de un algoritmo reactivo son poses absolutas» | **No** | Son comandos de velocidad (o a las ruedas) |
| «El campo de visión del sensor no afecta al algoritmo reactivo» | **No** | Solo reacciona a lo que el sensor ve |
| «El campo atractivo lo genera el espacio libre» | **No** | Lo genera el **destino** |
| «La suma de los campos atractivo y repulsivo nunca puede ser cero» | **No** | Puede serlo: es un **mínimo local** |
| «Las fuerzas empujan al robot hacia el potencial mínimo» | **Sí** | $F = -\nabla U$ apunta cuesta abajo |
| «El grafo de visibilidad maximiza la distancia a los obstáculos» | **No** | Eso es Voronoi; visibilidad da el camino más corto |
| «En un PRM, la fase de construcción se repite en cada consulta» | **No** | Se hace una vez (offline) y se reutiliza |
| «A\* con $h = 0$ es una búsqueda en anchura» | **No** | Es **Dijkstra** |
| «El DWA busca en todo el espacio de velocidades del robot» | **No** | Solo en $V_r = V_s \cap V_a \cap V_d$ |
| «En *trajectory rollout* se ejecuta la trayectoria predicha completa» | **No** | Solo hasta el siguiente ciclo de planificación |
