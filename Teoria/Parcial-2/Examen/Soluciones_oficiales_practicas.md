# Soluciones oficiales de las prácticas de los capítulos 4 y 5

Estas son las **soluciones que el profesor ha publicado en el campus** para los notebooks de los capítulos 4 (*Ground truth unleashed*) y 5 (*Localization*). Aquí solo está lo que dicen esas soluciones, traducido y explicado paso a paso: las respuestas a los *Thinking about it* y los resultados esperados de cada *Assignment*. Cuando la solución solo dice «Expected output in the notebook», se indica así, sin añadir nada.

Es muy probable que el examen pregunte por estas respuestas, así que conviene saberse **la idea de cada una y los números** (índices del láser, desviaciones típicas, la composición de poses de tf…). Para practicarlas, usa el [test de las soluciones oficiales](../../../web/parcial2/index.html?lesson=SOL#filters).

## Índice

1. [Práctica 4.1 · Landmark-based models](#1-práctica-41--landmark-based-models)
2. [Práctica 4.2 · Laser scanner](#2-práctica-42--laser-scanner)
3. [Práctica 4.3 · Playing with ROS2](#3-práctica-43--playing-with-ros2)
4. [Práctica 5.1 · Least Squares Global Localization](#4-práctica-51--least-squares-global-localization)
5. [Práctica 5.2 · EKF Localization](#5-práctica-52--ekf-localization)
6. [Práctica 5.3 · Particle Filter for Robot Localization](#6-práctica-53--particle-filter-for-robot-localization)
7. [Práctica 5.4 · Trying AMCL in ROS2](#7-práctica-54--trying-amcl-in-ros2)
8. [Ideas clave para el examen](#8-ideas-clave-para-el-examen)

## 1. Práctica 4.1 · Landmark-based models

### 1.1. Assignments

| Assignment | Qué pide | Qué dice la solución |
| --- | --- | --- |
| 1 | Expresar un landmark observado en coordenadas del mundo | Salida esperada en el notebook. Hay que dar el **jacobiano de la conversión polar → cartesiana** (abajo). |
| 2 | Añadir incertidumbre a la posición del robot | Salida esperada en el notebook. |
| 3 | Combinar observaciones del mismo landmark | Salida esperada ya en el notebook, aunque puede variar un poco. |

**El jacobiano del Assignment 1.** La observación llega en polares, $[r, \alpha]$, y se pasa a cartesianas con $x = r\cos\alpha$, $y = r\sin\alpha$. El jacobiano es la matriz de derivadas parciales de esas dos funciones respecto a $r$ (primera columna) y a $\alpha$ (segunda columna):

$$
J_{pol\to car} =
\begin{bmatrix}
\dfrac{\partial\, r\cos\alpha}{\partial r} & \dfrac{\partial\, r\cos\alpha}{\partial \alpha} \\[2mm]
\dfrac{\partial\, r\sin\alpha}{\partial r} & \dfrac{\partial\, r\sin\alpha}{\partial \alpha}
\end{bmatrix}
=
\begin{bmatrix}
\cos\alpha & -r\sin\alpha \\
\sin\alpha & r\cos\alpha
\end{bmatrix}
$$

Cómo sale cada término:

- Derivar respecto a $r$ deja solo el coseno o el seno: $\partial(r\cos\alpha)/\partial r = \cos\alpha$ y $\partial(r\sin\alpha)/\partial r = \sin\alpha$.
- Derivar respecto a $\alpha$ deja la $r$ multiplicando: $\partial(r\cos\alpha)/\partial\alpha = -r\sin\alpha$ (la derivada del coseno es menos el seno) y $\partial(r\sin\alpha)/\partial\alpha = r\cos\alpha$.

Lo que más se olvida: el **signo menos** de $-r\sin\alpha$ y el **factor $r$** de la segunda columna.

### 1.2. Thinking about it

**¿Por qué ignoramos la orientación cuando trabajamos con landmarks?**

Porque un landmark representa solo un **punto reconocible del espacio**, y un punto no tiene orientación. Pero para cambiar el sistema de referencia en el que está expresado el landmark usamos la **composición de poses**, que opera con poses $[x, y, \theta]$. Por eso, durante el cálculo, el landmark se trata como si tuviera pose, con una orientación añadida. Esa orientación es un valor **arbitrario**, puesto solo para poder componer una pose con un punto, así que en el resultado se puede ignorar sin problema.

**En los dos primeros assignments se calculó la covarianza $\Sigma_{m_1}$ del landmark observado por $R_1$ con la pose de $R_1$ perfectamente conocida y con incertidumbre. ¿Cuál es mayor? ¿Es mayor que la del robot? ¿Por qué?**

La del **segundo caso** (pose con incertidumbre) es la mayor. Es mayor que la incertidumbre de la lectura del sensor (que es todo lo que había en el primer caso) y que la incertidumbre de la pose del robot, porque **combina las dos fuentes de incertidumbre**: la del sensor y la de la pose.

**En el último assignment obtuvimos dos pdfs distintas para el mismo landmark. ¿Es una contradicción? ¿Cómo se combinan?**

**No es una contradicción.** Hay dos pdfs porque cada una se basa en una observación distinta:

- La primera es $p(m \mid z_1, x_1)$: la probabilidad de que el landmark esté en $m$ sabiendo que la observación $z_1$ se tomó desde la posición $x_1$.
- La segunda es $p(m \mid z_2, x_2)$.

Al combinarlas se obtiene $p(m \mid z_1, x_1, z_2, x_2)$, la distribución de probabilidad dadas **todas** las observaciones. Para combinarlas basta con **multiplicarlas**, con la fórmula vista en la primera lección. Esa multiplicación equivale a aplicar el **teorema de Bayes suponiendo que el prior de la posición del landmark es uniforme**.

## 2. Práctica 4.2 · Laser scanner

### 2.1. Assignments

| Assignment | Qué pide | Qué dice la solución |
| --- | --- | --- |
| 1 | Tomar una observación | Salida esperada en el notebook. |
| 2 | Explorar el entorno | Salida esperada en el notebook. |

### 2.2. Thinking about it

**¿Qué afecta más a la fiabilidad de las medidas: la varianza de la distancia o la del ángulo al que se toma la medida? ¿Cuál será mayor en sensores reales y por qué?**

Hay que separar dos cosas: qué error **influye más** y qué error **es más grande**.

- **Influye más el error en el ángulo.** Una pequeña imprecisión angular puede hacer que el pulso láser **no toque el borde de un obstáculo** y acabe dando una distancia que se equivoca incluso en **varios metros**.
- **En los sensores reales es mayor el error en la distancia.** El ángulo depende solo del **hardware del propio sensor** (el motor que gira y su electrónica de control), que se puede calibrar con cuidado en fábrica. La distancia, en cambio, depende de cómo interactúa el pulso con el **entorno** (reflexiones múltiples, interferencias con otras fuentes de luz, etc.), y eso no se puede controlar.

**Sin implementarlo: ¿cómo calcularíamos la incertidumbre de cada punto medido, en cartesianas? (Pista: ya lo hicimos con los landmarks.)**

Exactamente igual que con los landmarks, en dos pasos:

1. Propagar la incertidumbre de la medida de **polares a cartesianas**.
2. Pasarla del sistema de referencia **local al global**.

Los dos pasos (conversión polar → cartesiana y composición de poses) son **no lineales**, así que hay que aproximarlos con el **jacobiano**.

**Suponemos que conocemos la pose del robot. ¿Y si también tuviera incertidumbre? ¿Cómo se combinan las dos fuentes? (Pista: también lo hicimos con los landmarks.)**

El proceso vuelve a ser el mismo: se combina la incertidumbre de la medida con la de la pose del robot, como con los landmarks. La pose del robot interviene en el último paso (la composición de poses que pasa de local a global), así que hay que calcular el jacobiano adecuado: el de las **derivadas de la composición de poses respecto a la pose del robot**.

## 3. Práctica 4.3 · Playing with ROS2

### 3.1. Assignment 1: preparar el mundo

**Encontrar y abrir el fichero del mundo.** `ros2 pkg prefix --share mvsim` devuelve la carpeta `share` del paquete:

```bash
ros2 pkg prefix --share mvsim
# /opt/ros/jazzy/share/mvsim
sudo nano /opt/ros/jazzy/share/mvsim/mvsim_tutorial/demo_turtlebot_world.world.xml
```

Se puede usar `nano` o cualquier otro editor; hace falta `sudo` porque el fichero está en `/opt`.

**El XML modificado.** Se incluye la clase del TurtleBot3 **sin sus sensores por defecto**:

```xml
<include file="../definitions/turtlebot3_burger.vehicle.xml" default_sensors="false" />
```

El bloque `<vehicle name="r1" class="turtlebot3_burger">` conserva su `<init_pose>`, y a continuación van los `<include>` que da el enunciado: el del escáner láser (`laser1`) y el de la IMU (`imu1`). La simulación se lanza como siempre y aparece el robot con los haces del láser, como en la Fig. 1 del notebook. El panel de cámara de RViz2 queda **vacío** (el robot ya no tiene cámara).

### 3.2. Assignment 2: inventario de sensores

Se obtiene con `ros2 topic list -t` (topics con su tipo), `ros2 topic echo <topic> --once --no-arr` (un mensaje, sin arrays, para ver el `frame_id`) y `ros2 topic hz <topic>` (la frecuencia).

| Sensor | Topic | Tipo de mensaje | `frame_id` | Frecuencia |
| --- | --- | --- | --- | --- |
| Escáner láser 2D | `/laser1` | `sensor_msgs/msg/LaserScan` | `laser1` | ~10 Hz |
| IMU | `/imu1` | `sensor_msgs/msg/Imu` | `imu1` | ~200 Hz (menos si la simulación va más lenta que el tiempo real) |
| Encoders de rueda (odometría) | `/odom` | `nav_msgs/msg/Odometry` | `odom` | Unas decenas de Hz (un mensaje por paso de simulación) |

En la odometría, la pose está **expresada en `odom`** (`frame_id`), y `child_frame_id: base_link` es el frame **cuya pose se da**.

**¿Coinciden las frecuencias con la configuración de cada sensor en el fichero del mundo?** Sí: el láser tiene `sensor_hz="10.0"` y la IMU un `sensor_period_sec` de 1/200 s, es decir, 200 Hz. La IMU es la que más fácilmente baja de su frecuencia nominal cuando la simulación va más lenta que el tiempo real.

### 3.3. Assignment 3: anatomía de un scan

**Comandos.**

```bash
ros2 interface show sensor_msgs/msg/LaserScan   # definición del tipo de mensaje
ros2 topic echo /laser1 --once --no-arr          # un solo mensaje, sin sus arrays
```

**Campos de `LaserScan` frente a los parámetros de `Laser2D`.**

| Parámetro | Cómo se obtiene del mensaje | Valor |
| --- | --- | --- |
| Campo de visión | `angle_max - angle_min` = 3,1416 − (−3,1416) | 6,2832 rad = 360° |
| Resolución angular | `angle_increment` | 0,007864 rad = 0,45° |
| Distancia máxima | `range_max` | 16 m |
| Número de haces | longitud de `ranges` | 800 |

**¿Qué índice $k$ de `ranges` apunta justo al frente del robot? ¿Hacia dónde apuntan la primera y la última lectura?**

El ángulo del haz $k$ es $\alpha_k = \text{angle\_min} + k\cdot\text{angle\_increment}$. Al frente, $\alpha_k = 0$:

$$
k = \frac{-\text{angle\_min}}{\text{angle\_increment}} = \frac{3{,}1416}{0{,}007864} \approx 399{,}5
$$

No sale entero, así que los haces más cercanos al frente son el **399 y el 400** (el 400 apunta a 0,23°).

La primera lectura apunta a **−180°** y la última a **+180°**: es la **misma dirección, detrás del robot**. Con un campo de visión de 360°, el primer y el último haz se solapan.

### 3.4. Assignment 4: medir el ruido del escáner

Se ejecuta varias veces `ros2 topic echo /laser1 --once --field ranges` y se mira el mismo haz. Por ejemplo, el haz $k = 200$ (apunta a la **derecha** del robot) dio 1,605, 1,598, 1,604, 1,606 y 1,591 m. Los valores dependen de dónde esté el robot.

**¿Cuánto varían? ¿Es coherente con el `range_std_noise` del escáner?** Varían alrededor de **un centímetro**: en el ejemplo, una desviación típica de unos **0,006 m**. Es coherente con el `range_std_noise` del escáner: su argumento `sensor_std_noise` no aparece en el fichero del mundo, así que se aplica el **valor por defecto, 0,01 m**.

### 3.5. Assignment 5: configurar el escáner

**El bloque `<include>`.** Es el mismo `<include>` de `rplidar-a2.sensor.xml` de antes, con dos argumentos nuevos al final: `sensor_std_noise="0.10"` y `max_range="3.0"`.

**Compara el scan nuevo con el original: ¿qué ha cambiado y por qué?**

- Los puntos aparecen **dispersos** alrededor de paredes y columnas, que ahora se ven **gruesas**: la desviación típica del ruido en distancia es **diez veces mayor**, 10 cm en lugar de 1 cm.
- Las paredes y columnas a **más de 3 m ya no se ven**.

**¿Qué valor toma ahora `range_max`? ¿Y los haces que no chocan con nada dentro del alcance máximo?** Con `ros2 topic echo /laser1 --once --no-arr` y `ros2 topic echo /laser1 --once --field ranges`: `range_max` vale ahora **3 m**, y los haces que no encuentran nada a menos de 3 m devuelven **exactamente `range_max` (3.0)**. Otros drivers devuelven `inf`, así que un programa que use el scan debe **descartar las lecturas fuera de `[range_min, range_max]`**.

### 3.6. Assignment 6: el árbol tf del robot

**¿Qué frames tiene el árbol? ¿Cuáles son de sensores y cuál es su padre? ¿Qué frame no aparece en la figura?** Se genera con `ros2 run tf2_tools view_frames`. El árbol es:

```text
map → odom → base_link ─┬→ laser1          (sensor)
                        ├→ imu1            (sensor)
                        └→ base_footprint  (no aparece en la figura)
```

Los frames de los sensores son `laser1` e `imu1`, hijos de `base_link`. Todos los publica el nodo `mvsim`.

**¿Coincide la transformación de `base_link` a `laser1` con el `<include>` del escáner?** `ros2 run tf2_ros tf2_echo base_link laser1` da una traslación **[−0,032, 0,000, 0,171]** y ninguna rotación, que son exactamente los `sensor_x`, `sensor_y` (0 por defecto), `sensor_z` y `sensor_yaw` del `<include>` de `laser1`. Es la **pose $\mathbf{x}_s$ del escáner sobre el robot**.

**¿Qué representa la transformación de `odom` a `base_link`?** Se mira con `ros2 run tf2_ros tf2_echo odom base_link` mientras se publica en `/cmd_vel` desde otro terminal. Es la **pose del robot $\mathbf{x}$ estimada por la odometría**, en el frame `odom`, que empieza en la pose donde arrancó la simulación. Es la misma pose que se publica en el topic `/odom`.

**¿Coincide la pose del escáner en `odom` calculada a mano con la transformación de `odom` a `laser1`?** Sí. La pose del escáner en `odom` es la composición $\mathbf{x} \oplus \mathbf{x}_s$. Con los datos del ejemplo:

- $\mathbf{x}$ = `odom → base_link` = $[-0{,}720,\ 0{,}733,\ -3{,}095]^T$ (−177,3°), con altura 0.
- $\mathbf{x}_s = [-0{,}032,\ 0,\ 0]^T$, con altura 0,171 m.

$$
\begin{aligned}
x &= -0{,}720 + \cos(-3{,}095)\cdot(-0{,}032) = -0{,}720 + (-0{,}9989)(-0{,}032) = -0{,}688 \\
y &= 0{,}733 + \sin(-3{,}095)\cdot(-0{,}032) = 0{,}733 + (-0{,}0466)(-0{,}032) = 0{,}735 \\
\theta &= -3{,}095 + 0 = -3{,}095 \\
z &= 0 + 0{,}171 = 0{,}171
\end{aligned}
$$

(Los términos con $y_s$ desaparecen porque $y_s = 0$.) Es exactamente la traslación **[−0,688, 0,735, 0,171]** y el yaw (−177,3°) que imprime `ros2 run tf2_ros tf2_echo odom laser1`.

### 3.7. Thinking about it

**La clase `Laser2D` del notebook 4.2 devolvía cada lectura como un par $[r_k, \alpha_k]^T$. ¿Qué gana un mensaje `LaserScan` guardando solo las distancias?**

**Tamaño.** Los haces se emiten siempre a los mismos ángulos, equiespaciados, así que guardar el ángulo de cada lectura sería redundante: se calculan con `angle_min` y `angle_increment`. Guardar solo las distancias **reduce el mensaje a la mitad**, lo que importa en un sensor que publica cientos de lecturas varias veces por segundo.

**¿Qué problema tendría un algoritmo de mapeo que tratara como obstáculos reales las lecturas iguales a `range_max`?**

Esas lecturas significan que el haz **no chocó con nada** dentro del alcance máximo. Tratarlas como obstáculos añadiría **obstáculos que no existen**: en zonas abiertas, el mapa mostraría una **pared falsa a distancia `range_max`** alrededor del robot, en sitios que en realidad están libres (o son desconocidos).

**¿Qué ganamos y qué perdemos al aumentar el número de haces de un escáner?**

- **Ganamos resolución angular:** más detalle, y se detectan objetos pequeños o lejanos que caerían entre dos haces.
- **Perdemos en cantidad de datos:** mensajes más grandes, y más memoria y cómputo para procesar cada scan. Además, esos sensores suelen ser más caros o escanear a menor frecuencia.

## 4. Práctica 5.1 · Least Squares Global Localization

En el curso, la 5.1 es opcional, pero sus soluciones oficiales también se han publicado y se incluyen aquí.

### 4.1. Assignments

| Assignment | Qué pide | Qué dice la solución |
| --- | --- | --- |
| 1 | Jugar con un robot en un pasillo | Salida esperada en el notebook. |
| 2 | Añadir incertidumbre creciente | Salida esperada en el notebook. |
| 3a | Calcular las distancias del robot a los landmarks | Salida esperada en el notebook. |
| 3b | Implementar el algoritmo | Salida ya en el notebook, aunque saldrá distinta porque el mapa y el ruido son aleatorios. |

### 4.2. Thinking about it

**¿Qué dimensiones tienen los residuos de error? ¿Dependen del número de observaciones?**

El vector de error $\mathbf{e} = \mathbf{z} - \mathbf{h}(\hat{\mathbf{x}})$ tiene **un elemento por observación**, así que su dimensión es **(número de landmarks × 1)**, por ejemplo **7×1** en la demo: sí depende del número de observaciones. El **residuo**, su norma $\lVert\mathbf{e}\rVert$, es un **escalar**.

**¿Por qué Weighted LS da mejores resultados que LS?**

Porque **no todas las medidas son igual de fiables**: aquí, **cuanto mayor es la distancia, mayor es el ruido**. Weighted LS da **menos peso a las medidas menos fiables** (las de mayor varianza), mientras que LS confía en todas por igual. En el pasillo, el robot está a **3 m**: Weighted LS obtiene **3,01 m** y LS **3,24 m**.

**¿Cuál es el número mínimo de landmarks para localizar el robot? ¿Por qué?**

**Tres, no alineados.** La posición tiene dos incógnitas, $x$ e $y$, así que hacen falta al menos dos medidas de distancia; pero **dos circunferencias se cortan en dos puntos**, y la posición queda ambigua. Un **tercer landmark** dice cuál de los dos es el bueno (**trilateración**). La orientación $\theta$ no se puede estimar de ningún modo, porque las medidas solo de distancia no dependen de ella.

**Prueba distintas «calidades» del sensor de distancia. ¿Hay algún valor de su varianza con el que LS falle?**

Sí, en los dos extremos:

- **Varianza grande** (p. ej. `desv_d = 2` o más): las medidas son tan ruidosas que la estimación acaba lejos de la pose real, a menudo **sin converger en las 10 iteraciones**; con valores muy grandes, algunas distancias incluso salen **negativas** y el cálculo se rompe.
- **Varianza exactamente 0:** también falla, porque $Q$ pasa a ser una **matriz de ceros** y **no se puede invertir**.

**Prueba también distintos valores de la incertidumbre de la odometría. ¿A qué afecta?**

**Solo a la estimación inicial** (`R1.pose`). Cuanto mayor es la incertidumbre de la odometría, más lejos de la pose real empieza Gauss-Newton, así que **necesita más iteraciones** y puede no converger dentro del máximo. Cuando converge, la **precisión del resultado es más o menos la misma**, porque depende de las medidas, no de la estimación inicial.

## 5. Práctica 5.2 · EKF Localization

### 5.1. Assignments

| Assignment | Qué pide | Qué dice la solución |
| --- | --- | --- |
| 1 | Obtener una observación de un landmark aleatorio | Salida esperada en el notebook. |
| 2 | Simular el movimiento del robot | Salida esperada en el notebook. |
| 3 | Jacobianos del modelo de observación | Salida esperada en el notebook. |
| 4 | Completar el EKF | Salida esperada en el notebook. |
| 5 | Implementar el FoV de un sensor | Salida esperada en el notebook. |

### 5.2. Thinking about it

**¿Qué dimensiones tiene el jacobiano del modelo de observación ($H_t$)? ¿Por qué?**

$(2\cdot\text{num\_obs},\ 3)$, porque se **apila verticalmente una matriz de (2, 3) por cada observación**: cada observación aporta 2 filas (distancia y ángulo) y hay 3 columnas, una por componente de la pose $[x, y, \theta]$. Por ejemplo, con 3 landmarks observados, $H_t$ es 6×3.

**Evolución de las poses ideal, real y estimada con el EKF (sensor inicial).**

Como el robot **observa un landmark en cada iteración**, la pose estimada queda **muy cerca de la real**. La pose ideal y la real no coinciden porque el movimiento tiene ruido.

**Evolución de las poses ideal, real y estimada con el sensor con FOV. Atención a sus incertidumbres.**

- Si **no se observa ningún landmark**, la incertidumbre **crece**: el EKF hace la predicción, pero no la actualización.
- Cuando se observa **un landmark (o más)**, la incertidumbre **disminuye**: se puede hacer la actualización y refinar la pose predicha.

**¿Qué pasa en el EKF cuando el robot ejecuta un comando de movimiento pero no puede medir ningún landmark (todos fuera del FOV)?**

La nueva pose se puede **seguir estimando con el paso de predicción**, pero **no se puede hacer la actualización**, así que la **incertidumbre de la pose crece**.

## 6. Práctica 5.3 · Particle Filter for Robot Localization

| Assignment | Qué pide | Qué dice la solución |
| --- | --- | --- |
| 1 | Muestrear partículas | Salida esperada en el notebook. |
| 2 | Evaluar partículas | Salida esperada en el notebook. |
| 3 | Estimar la pose real a partir de la evaluación de las partículas | Salida esperada en el notebook. |
| 4 | Remuestrear partículas | Salida esperada en el notebook. |
| 5 | Juntarlo todo | Salida esperada en el notebook. |

La solución oficial de la 5.3 no incluye preguntas de discusión: solo remite a las salidas del notebook.

## 7. Práctica 5.4 · Trying AMCL in ROS2

### 7.1. Assignment 1: lanzar la demo

**Captura de RViz2.** RViz2 muestra el mapa, el scan, la estimación de AMCL y sus partículas, y la pose de la odometría **alejándose** de ellas, como en la Fig. 1 del notebook.

**Entradas y salidas de AMCL.** Se obtienen con `ros2 node list` y `ros2 node info /amcl`:

| | Topic | Tipo | Qué es |
| --- | --- | --- | --- |
| Entrada | `/scanner1` | `sensor_msgs/msg/LaserScan` | El scan láser: la observación $\mathbf{z}_t$. |
| Entrada | `/initialpose` | `geometry_msgs/msg/PoseWithCovarianceStamped` | Una pose inicial (y su incertidumbre), p. ej. dada desde RViz2. |
| Entrada | `/map` | `nav_msgs/msg/OccupancyGrid` | El mapa $\mathbf{m}$, publicado por `map_server`. |
| Entrada | `/tf` | `tf2_msgs/msg/TFMessage` | La odometría: la pose de `base_link` en `noisy_odom`, de la que AMCL saca el movimiento $\mathbf{u}_t$. |
| Salida | `/amcl_pose` | `geometry_msgs/msg/PoseWithCovarianceStamped` | La pose estimada y su covarianza. |
| Salida | `/particle_cloud` | `nav2_msgs/msg/ParticleCloud` | Las partículas. |
| Salida | `/tf` | `tf2_msgs/msg/TFMessage` | La transformación `map → noisy_odom`. |

**El árbol tf.** Se genera con `ros2 run tf2_tools view_frames`:

```text
map → noisy_odom → base_link ─┬→ scanner1        (el escáner láser)
                              └→ base_footprint
map → odom   (estática, solo para mostrar el ground truth en RViz2)
```

**AMCL estima la pose del robot en el mapa, `map → base_link`. ¿Por qué no puede publicarla directamente en tf? ¿Qué representa entonces `map → noisy_odom`? ¿Cómo se obtiene de ella la pose estimada por AMCL?**

- En un árbol tf **cada frame tiene un solo padre**, y el padre de `base_link` ya es `noisy_odom`, fijado por la odometría. Si AMCL publicara `map → base_link`, `base_link` tendría **dos padres**.
- Por eso AMCL publica `map → noisy_odom`: **dónde está el origen de la odometría en el mapa**, es decir, la **corrección de su deriva acumulada**.
- Encadenando las dos transformaciones se obtiene la pose estimada por AMCL:

$$
\mathbf{x}_{map \to base} = \mathbf{x}_{map \to odom} \oplus \mathbf{x}_{odom \to base}
$$

Es la estructura estándar de la **REP 105**, `map → odom → base_link`, donde `noisy_odom` hace el papel de `odom`.

### 7.2. Assignment 2: ¿quién sabe dónde está el robot?

**Captura de las tres poses.** Tras conducir un rato, el ground truth (**rojo**) y la estimación de AMCL (**verde**) siguen juntos, mientras que la odometría (**azul**) se ha alejado de ellos:

![RViz2: la flecha verde (AMCL) y la roja (ground truth) casi superpuestas; la azul (odometría) desplazada a un lado](img/sol_5.4_tres_poses.png)

Cómo leer la captura:

- La flecha **verde** (`pose_AMCL`) y la **roja** (`pose_GT`) salen del robot casi superpuestas: AMCL sabe dónde está el robot.
- La flecha **azul** (`pose_Odometry`) está desplazada a un lado: es la deriva de la odometría.
- El **cono amarillo** alrededor de la flecha de AMCL es su incertidumbre en orientación, y los puntos verdes pegados al robot son las partículas, muy concentradas.

**Posiciones de las tres poses y errores.** Se obtienen con `ros2 topic echo /base_pose_ground_truth --once --field pose.pose`, y lo mismo con `/noisy_odom` y `/amcl_pose`. Por ejemplo:

| Pose | Posición $(x, y)$ | Error respecto al ground truth |
| --- | --- | --- |
| Ground truth | (2,338, 0,521) | — |
| Odometría | (−0,005, −0,748) | 2,66 m |
| AMCL | (2,351, 0,519) | 0,01 m |

El error es la distancia euclídea a la pose real:

$$
\begin{aligned}
e_{odom} &= \sqrt{(2{,}338 + 0{,}005)^2 + (0{,}521 + 0{,}748)^2} = \sqrt{2{,}343^2 + 1{,}269^2} = \sqrt{7{,}10} \approx 2{,}66\ \text{m} \\
e_{AMCL} &= \sqrt{(2{,}351 - 2{,}338)^2 + (0{,}519 - 0{,}521)^2} = \sqrt{0{,}013^2 + 0{,}002^2} \approx 0{,}01\ \text{m}
\end{aligned}
$$

Los valores de cada uno serán distintos, pero el error de la odometría debe ser **mucho mayor** que el de AMCL.

**¿Por qué el error de la odometría no para de crecer y el de AMCL no?**

- La odometría **solo integra el movimiento**, que está afectado por el **deslizamiento de las ruedas**, así que sus errores se **acumulan sin límite**.
- AMCL también predice con la odometría, pero **corrige la predicción con cada scan**: las partículas cuyo scan proyectado no encaja con el mapa reciben **pesos bajos** y se **descartan en el remuestreo**. Así el error se mantiene **acotado** (unos pocos centímetros) mientras los scans encajen con el mapa.

### 7.3. Assignment 3: mirar las partículas

**¿Cuántas partículas $M$ usa AMCL? ¿Por qué ese número?** `ros2 topic echo /particle_cloud --once --no-arr` imprime `particles: '<sequence type: nav2_msgs/msg/Particle, length: 501>'`, es decir, $M = 501$. Cuando el robot está bien localizado, las partículas están concentradas y **KLD-sampling** mantiene su número en el **mínimo, 500 (más una)**.

**¿Son distintos los pesos de las partículas? ¿Por qué?** Con `ros2 topic echo /particle_cloud --once --field particles | head -c 2000` se ve que **todos los pesos son iguales**:

$$
w = \frac{1}{M} = \frac{1}{501} = 0{,}001996
$$

AMCL **remuestrea tras cada actualización**, y después del remuestreo (SIR) todas las partículas tienen el mismo peso, $1/M$, como en el notebook 5.3. La información de los pesos pasa a estar en **cuántas partículas hay en cada región**.

### 7.4. Assignment 4: leer la covarianza

**Desviaciones típicas $\sigma_x$, $\sigma_y$ y $\sigma_\theta$. ¿Coinciden con el tamaño de la elipse y del cono en RViz2?** Se leen de `ros2 topic echo /amcl_pose --once`. La covarianza de `PoseWithCovarianceStamped` es una matriz 6×6 guardada como un vector de 36 elementos, fila a fila, en el orden $(x, y, z, \text{roll}, \text{pitch}, \text{yaw})$. Las varianzas que interesan están en la diagonal:

| Elemento | Posición en la matriz 6×6 | Varianza | Desviación típica |
| --- | --- | --- | --- |
| 0 | (0, 0) → $x$ | 0,0032 | $\sigma_x = \sqrt{0{,}0032} = 0{,}057$ m |
| 7 | (1, 1) → $y$ | 0,0056 | $\sigma_y = \sqrt{0{,}0056} = 0{,}075$ m |
| 35 | (5, 5) → yaw | 0,0043 | $\sigma_\theta = \sqrt{0{,}0043} = 0{,}066$ rad = 3,8° |

El elemento $(i, i)$ está en la posición $6i + i = 7i$: 0, 7 y 35 para $i = 0, 1, 5$. Y para pasar de radianes a grados: $0{,}066 \cdot 180/\pi \approx 3{,}8°$.

**Sí coinciden:** la elipse abarca unos pocos centímetros alrededor del robot y el cono unos pocos grados, lo que también encaja con el error pequeño de AMCL en el Assignment 2.

### 7.5. Assignment 5: perderse y reencontrarse

**Localización global. ¿Convergió al sitio correcto?** El servicio es de tipo `std_srvs/srv/Empty` y se llama así:

```bash
ros2 service type /reinitialize_global_localization
# std_srvs/srv/Empty
ros2 service call /reinitialize_global_localization std_srvs/srv/Empty
```

Justo después de llamarlo, las partículas se reparten por **todo el espacio libre del mapa** y la incertidumbre es **enorme**:

![RViz2 tras reinicializar la localización global: partículas verdes por todo el mapa y una elipse morada y un cono amarillo gigantes](img/sol_5.4_localizacion_global.png)

Cómo leer la captura: las flechitas verdes (partículas) llenan todo el espacio libre del almacén, y la **elipse morada** (incertidumbre en posición) y el **cono amarillo** (incertidumbre en orientación) cubren una zona enorme.

A veces AMCL converge a la pose correcta, como en la Fig. 6 del notebook, pero **a menudo converge a una pose equivocada con una covarianza pequeña**: el almacén tiene muchos sitios que se parecen (p. ej. los **pasillos entre las estanterías**), sus scans son casi iguales y nada le dice a AMCL cuál es el correcto. Funciona mejor desde **sitios distintivos**, como la zona libre a la izquierda del mapa.

**El robot secuestrado. ¿Se recupera AMCL? ¿Cuánto tarda?** Justo después del secuestro, las partículas y la estimación de AMCL están lejos de la pose real del robot (rojo):

![RViz2 tras el secuestro: la flecha roja del ground truth abajo a la izquierda; las partículas y pose_AMCL, movidas con 2D Pose Estimate, lejos, arriba a la derecha](img/sol_5.4_robot_secuestrado.png)

Cómo leer la captura: la flecha **roja** (ground truth) marca dónde está realmente el robot; las **partículas y `pose_AMCL`** se han movido a un sitio equivocado con la herramienta **2D Pose Estimate** de RViz2 (así se simula el secuestro). En el panel de la izquierda se ve que 2D Pose Estimate publica en `/initialpose`.

**Sí, y rápido:** por ejemplo, tras colocar AMCL a **7 m** del robot, volvió a la pose correcta (con un error de **0,07 m**) tras conducir solo **2-3 segundos**. Justo después del salto, los scans encajan de repente **muy mal** con el mapa, así que AMCL **inyecta partículas aleatorias por todo el mapa**: las que caen cerca de la pose real reciben pesos altos y se imponen en el remuestreo.

### 7.6. Assignment 6: ¿cuántas partículas hacen falta?

```bash
ros2 param set /amcl min_particles 10
ros2 param set /amcl max_particles 20
```

**Con 10-20 partículas, ¿la localización es mejor o peor que con los valores por defecto? ¿Refleja la elipse el error real?**

**Peor.** AMCL sigue al robot, pero su estimación **deambula alrededor de la pose real**: unos **10 cm** de media (a veces 20-30 cm) y hasta **10-15° al girar**, en lugar de unos pocos centímetros y grados. Y la **elipse se hace aún más pequeña**, así que **ya no refleja el error real**: con tan pocas partículas la creencia está mal representada y AMCL se vuelve **demasiado confiado** (*overconfident*).

### 7.7. Thinking about it

**Justo al empezar, la odometría puede ser tan precisa como AMCL, o más. ¿Para qué hace falta AMCL?**

- Porque el error de la odometría **sigue creciendo** mientras el robot se mueve (sobre todo **al girar**), así que al cabo de un rato deja de servir, mientras que AMCL corrige su estimación con los scans y mantiene el error **acotado**.
- Además, la odometría necesita **conocer la pose inicial**, mientras que AMCL también localiza el robot cuando la pose inicial es **desconocida** (localización global) o **errónea** (robot secuestrado).

**La odometría de esta demo deriva mucho al girar y, aun así, AMCL mantiene el robot bien localizado. ¿Funcionaría igual sin odometría? ¿Y sin láser?**

**No en ninguno de los dos casos**, porque necesita los dos pasos del filtro:

- **Sin odometría no hay predicción:** las partículas no se moverían con el robot, y los scans solo podrían corregirlas mientras el robot siguiera cerca de ellas, así que AMCL se perdería pronto.
- **Sin láser no hay corrección:** AMCL solo haría la predicción, así que su estimación derivaría igual que la odometría, con una nube de partículas cada vez más grande.

**El almacén de la demo tiene muchos sitios parecidos. ¿Qué se podría hacer para que la localización global fuera más fiable en un entorno así?**

- **Dar a los scans algo que distinga esos sitios:** añadir **landmarks distintivos** (marcadores, reflectores, códigos QR) o usar **otros sensores** (una cámara, un LiDAR 3D, balizas WiFi).
- **Ayudar a AMCL:** usar **más partículas**, conducir el robot por **sitios distintivos** antes de fiarse de su estimación, o darle una **pose inicial aproximada**.

## 8. Ideas clave para el examen

| Tema | Lo que hay que recordar |
| --- | --- |
| Jacobiano polar → cartesiana | $\begin{bmatrix}\cos\alpha & -r\sin\alpha\\ \sin\alpha & r\cos\alpha\end{bmatrix}$ |
| Orientación de un landmark | Un punto no tiene orientación; se añade una arbitraria solo para poder componer poses, y luego se ignora. |
| Incertidumbre del landmark | Con pose incierta es mayor que la del sensor y que la del robot: suma las dos fuentes. |
| Dos pdfs del mismo landmark | No es contradicción: se multiplican → Bayes con prior uniforme. |
| Error de ángulo frente a distancia | El de ángulo influye más; el de distancia es mayor en sensores reales (depende del entorno). |
| Incertidumbre de un punto del láser | Polar → cartesiana → global, linealizando con jacobianos; si la pose es incierta, jacobiano de la composición respecto a la pose. |
| Sensores del TurtleBot3 en MVSim | `/laser1` LaserScan ~10 Hz; `/imu1` Imu ~200 Hz; `/odom` Odometry, decenas de Hz. |
| LaserScan | 360°, `angle_increment` = 0,007864 rad = 0,45°, `range_max` = 16 m, 800 haces; frente en $k \approx 399{,}5$ (haces 399 y 400). |
| Ruido del láser | `sensor_std_noise` por defecto 0,01 m; con 0,10 m las paredes se ven gruesas. |
| Haces sin obstáculo | Devuelven `range_max` (o `inf` en otros drivers): descartar lo que está fuera de `[range_min, range_max]`; si no, paredes falsas. |
| tf del TurtleBot3 | `map → odom → base_link → {laser1, imu1, base_footprint}`; `base_link → laser1` = [−0,032, 0, 0,171]. |
| LS frente a Weighted LS | WLS pesa menos las medidas ruidosas: 3,01 m frente a 3,24 m (real: 3 m). Mínimo 3 landmarks no alineados. |
| $H_t$ del EKF | $(2\cdot\text{num\_obs}, 3)$. Sin landmarks en el FOV: solo predicción → la incertidumbre crece. |
| AMCL | Publica `map → noisy_odom` (un solo padre por frame); $M = 501$ con pesos $1/501$ tras el remuestreo; covarianza: elementos 0, 7 y 35. |
| Global y secuestro | Global: a menudo converge a un pasillo equivocado; secuestro: se recupera en 2-3 s inyectando partículas aleatorias. |
| Pocas partículas | Peor estimación y elipse más pequeña: AMCL demasiado confiado. |
