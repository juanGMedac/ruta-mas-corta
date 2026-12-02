# La ruta más corta · Interciclo DAW

Juego para pizarra digital sobre el **problema del viajante** (TSP, *Travelling Salesman Problem*).
Salen varias ciudades del mundo al azar y el concursante traza con el dedo, el lápiz o el ratón el camino que cree más corto para visitarlas todas. Después el programa calcula la **ruta óptima exacta** y compara.

Está hecho solo con tecnologías web estándar: **HTML5, CSS3 y JavaScript (módulos ES)**, sin frameworks ni dependencias en tiempo de ejecución.

---

## 1. Cómo ponerlo en marcha

Los módulos ES (`<script type="module">`) **no funcionan abriendo el fichero con doble clic** (`file://`): el navegador los bloquea por la política CORS. Hace falta un servidor web local:

- **VS Code** → extensión *Live Server* → clic derecho en `index.html` → *Open with Live Server*.
- **Python** → en la carpeta del proyecto: `python -m http.server 8000` y abrir `http://localhost:8000`.
- **Node** → `npx serve .`

Las pruebas automáticas están en `tests/pruebas.html` (se abren igual, con el servidor).

## 2. Estructura del proyecto

```
ruta-mas-corta/
├── index.html              Estructura de la página (controles, mapa, panel)
├── css/
│   └── estilos.css         Estilos, tema claro/oscuro y responsive
├── js/
│   ├── main.js             CONTROLADOR: eventos, une modelo y vista
│   ├── juego.js            MODELO: clase Partida y selección de ciudades
│   ├── tsp.js              ALGORITMOS: fuerza bruta, Held-Karp, vecino más cercano
│   ├── geo.js              Proyección del mapa y cálculo de distancias
│   ├── mapa.js             VISTA: dibujo en SVG y trazado a mano alzada
│   ├── temporizador.js     Cuenta atrás
│   ├── ranking.js          Ranking persistente con localStorage
│   └── datos/
│       ├── ciudades.js     Catálogo de 70 ciudades (nombre, lat, lon)
│       └── mapa.js         Siluetas de continentes y fronteras (generado)
├── tests/
│   └── pruebas.html        Pruebas automáticas y comparativa de tiempos
└── herramientas/
    ├── generar-mapa.mjs    Script Node que genera js/datos/mapa.js
    └── package.json
```

### Arquitectura

Se sigue una separación **Modelo – Vista – Controlador** simplificada:

| Capa | Módulos | ¿Toca el DOM? |
|---|---|---|
| Datos y lógica pura | `ciudades.js`, `geo.js`, `tsp.js` | No |
| Modelo | `juego.js` (clase `Partida`) | No |
| Vista | `mapa.js` (clase `VistaMapa`) | Solo el `<svg>` |
| Controlador | `main.js` | Sí: lee controles y escucha eventos |
| Servicios | `temporizador.js`, `ranking.js` | No (usan `setInterval` y `localStorage`) |

Como `geo.js`, `tsp.js` y `juego.js` no dependen del navegador, se pueden probar por separado (ver `tests/pruebas.html`) e incluso reutilizar en Node.

## 3. Flujo de una partida

1. `main.js` llama a `seleccionarCiudades()` y crea una `Partida`. La ciudad 0 es la de salida.
2. La `Partida` calcula la **matriz de distancias** `D[i][j]` con la función elegida (mapa o globo).
3. El usuario dibuja. Con **Pointer Events** (`pointerdown`, `pointermove`, `pointerup`) se recibe igual el ratón, el dedo o el lápiz. Cada punto se convierte a coordenadas del `viewBox` con `getScreenCTM().inverse()`.
4. Si un punto del trazo pasa a menos de `RADIO_CAPTURA` de una ciudad no visitada, `partida.visitar(i)` la añade a la ruta en ese orden.
5. Al pulsar **Comprobar** (o al acabarse el tiempo), `partida.resolver()` ejecuta Held-Karp y el vecino más cercano, y la vista anima la ruta óptima.
6. El resultado se guarda en el `Ranking` (`localStorage`).

## 4. Conceptos que se trabajan

### 4.1 Proyección del mapa (`geo.js`)
Se usa la **proyección equirectangular**: `x` es proporcional a la longitud e `y` a la latitud. Es la más sencilla, pero deforma: cuanto más lejos del ecuador, más se estira el mapa en horizontal (Groenlandia parece enorme).

### 4.2 Dos formas de medir
- **Modo mapa** (`distanciaPlana`): distancia euclídea sobre el mapa plano, pasada a km con la escala del ecuador. Es lo que el jugador "ve", así que es el modo justo para jugar.
- **Modo globo** (`distanciaHaversine`): distancia real sobre la esfera con la **fórmula del semiverseno**. Las rutas reales (arcos de círculo máximo) se ven **curvas** en el mapa plano. Por eso los aviones a Los Ángeles pasan por Groenlandia.

### 4.3 El problema del viajante (`tsp.js`)
Con *n* ciudades y salida fija hay (n−1)! rutas posibles:

| Ciudades | Rutas posibles |
|---:|---:|
| 5 | 24 |
| 8 | 5.040 |
| 10 | 362.880 |
| 12 | 39.916.800 |
| 20 | 1,2 · 10¹⁷ |

Se comparan tres algoritmos:

| Algoritmo | Tipo | Coste | ¿Óptimo? |
|---|---|---|---|
| `fuerzaBruta` | Backtracking con poda | O(n!) | Sí |
| `heldKarp` | Programación dinámica con máscaras de bits | O(n² · 2ⁿ) | Sí |
| `vecinoMasCercano` | Voraz (*greedy*) | O(n²) | No siempre |

**Held-Karp** guarda en `dp[S][j]` la longitud mínima de un camino que sale de 0, pasa exactamente por las ciudades del conjunto `S` y acaba en `j`. Los conjuntos se codifican como **máscaras de bits** (`0b1011` = ciudades {1, 2, 4}) y se usan los operadores `&`, `|`, `^` y `<<`.

### 4.4 JavaScript moderno usado
Módulos ES (`import`/`export`) · clases con campos y métodos privados (`#metodo`) · *getters* · desestructuración · parámetros por defecto · encadenamiento opcional (`?.`) y `??` · *template literals* · `Array.prototype.at()` · *typed arrays* (`Float64Array`, `Int8Array`) · `Intl` con `toLocaleString('es-ES')` · `try/catch` sin variable · `async/await` (pantalla completa).

### 4.5 SVG y CSS
`viewBox` para escalar el mapa a cualquier pantalla · capas `<g>` · `paint-order` para el halo de las etiquetas · animación de dibujado con `pathLength` + `stroke-dashoffset` · variables CSS con `light-dark()` para tema claro/oscuro · Grid y Flexbox · `clamp()` para tipografía fluida · `touch-action: none` para dibujar en pantallas táctiles · `prefers-reduced-motion`.

### 4.6 Seguridad
Los nombres de equipo los escribe el usuario, así que se insertan con `textContent` y no con `innerHTML` (evita inyección de HTML / XSS). En el SVG, los nombres de ciudad pasan por la función `escapar()`.

## 5. Ejercicios propuestos

**Nivel básico**
1. Añade 5 ciudades nuevas a `ciudades.js` (busca sus coordenadas) y comprueba que salen en el juego.
2. Añade la opción de 15 segundos al selector de tiempo.
3. Cambia la paleta de colores modificando solo las variables CSS de `:root`.
4. Muestra al final la lista de ciudades de la ruta óptima en orden (`Sevilla → Roma → …`).

**Nivel medio**
5. Añade un selector de **región** (Europa, América, Asia…) que filtre las ciudades y ajuste el `viewBox` para hacer zoom.
6. Muestra los km de **cada tramo** de la ruta del jugador al pasar el ratón por encima (`<title>` dentro del `<path>` o un *tooltip* propio).
7. Añade un botón "Exportar ranking" que copie el ranking al portapapeles en formato CSV (`navigator.clipboard.writeText`).
8. Añade sonido al visitar una ciudad con la Web Audio API.

**Nivel avanzado**
9. Implementa la mejora **2-opt** sobre la ruta del vecino más cercano y añádela a la comparativa. ¿Cuánto se acerca al óptimo?
10. Mueve el cálculo de Held-Karp a un **Web Worker** y permite hasta 18 ciudades sin congelar la interfaz.
11. Escribe las pruebas de `tests/pruebas.html` con un framework real (Vitest o Jest) y ejecútalas con `npm test`.
12. Rehaz la aplicación como **SPA en React + Redux Toolkit**: un *slice* `partida` (ciudades, ruta, estado) y otro `ranking`, reutilizando `geo.js` y `tsp.js` tal cual.

## 6. Créditos

- Siluetas del mapa: [Natural Earth](https://www.naturalearthdata.com/) (dominio público), a través del paquete npm [`world-atlas`](https://github.com/topojson/world-atlas). Convertidas a SVG con `d3-geo` (ver `herramientas/`).
- Tipografía: [Archivo](https://fonts.google.com/specimen/Archivo) (Google Fonts, licencia OFL). Sin conexión se usa la fuente del sistema.
- Algoritmo de Held-Karp: M. Held y R. M. Karp, *A Dynamic Programming Approach to Sequencing Problems* (1962).
