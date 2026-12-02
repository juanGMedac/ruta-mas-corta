/**
 * tsp.js
 * ----------------------------------------------------------------------------
 * El Problema del Viajante (TSP, Travelling Salesman Problem):
 * dadas N ciudades y las distancias entre ellas, encontrar el recorrido más
 * corto que las visite todas una sola vez (y, si es "cerrado", vuelva al origen).
 *
 * Es un problema NP-difícil: no se conoce ningún algoritmo exacto que lo
 * resuelva en tiempo polinómico. Aquí hay tres enfoques para compararlos:
 *
 *   1. fuerzaBruta       → exacto, prueba todas las permutaciones: O(n!)
 *   2. heldKarp          → exacto, programación dinámica:          O(n² · 2ⁿ)
 *   3. vecinoMasCercano  → heurístico voraz, rápido pero no óptimo: O(n²)
 *
 * Todas las funciones trabajan con una MATRIZ DE DISTANCIAS D, donde D[i][j]
 * es la distancia entre la ciudad i y la j. La ciudad 0 es siempre la salida.
 * Una "ruta" es un array de índices, p. ej. [0, 3, 1, 2].
 */

/**
 * Construye la matriz de distancias N×N.
 * @param {Array} ciudades
 * @param {(a, b) => number} fnDistancia distanciaPlana o distanciaHaversine
 */
export function matrizDistancias(ciudades, fnDistancia) {
  return ciudades.map((a) => ciudades.map((b) => fnDistancia(a, b)));
}

/**
 * Longitud total de una ruta.
 * @param {number[]} ruta  Índices de ciudades en orden de visita
 * @param {number[][]} D   Matriz de distancias
 * @param {boolean} cerrada Si es true, suma también la vuelta al origen
 */
export function longitudRuta(ruta, D, cerrada) {
  let total = 0;
  for (let i = 1; i < ruta.length; i++) total += D[ruta[i - 1]][ruta[i]];
  if (cerrada && ruta.length > 1) total += D[ruta[ruta.length - 1]][ruta[0]];
  return total;
}

/**
 * FUERZA BRUTA: genera todas las permutaciones de las ciudades 1..n-1
 * (la 0 queda fija como salida) y se queda con la más corta.
 * Con 10 ciudades son 9! = 362.880 rutas; con 13 ya son 479 millones.
 * Se incluye para comparar y para verificar que Held-Karp es correcto.
 */
export function fuerzaBruta(D, cerrada) {
  const n = D.length;
  const resto = [...Array(n).keys()].slice(1); // [1, 2, …, n-1]
  let mejor = { ruta: [0], km: n === 1 ? 0 : Infinity };

  // Backtracking: vamos construyendo la ruta y deshaciendo la última elección.
  const ruta = [0];
  const usado = new Array(n).fill(false);
  function explorar(kmHastaAhora) {
    if (kmHastaAhora >= mejor.km) return; // poda: ya es peor que la mejor
    if (ruta.length === n) {
      const km = kmHastaAhora + (cerrada ? D[ruta[n - 1]][0] : 0);
      if (km < mejor.km) mejor = { ruta: [...ruta], km };
      return;
    }
    for (const c of resto) {
      if (usado[c]) continue;
      usado[c] = true;
      ruta.push(c);
      explorar(kmHastaAhora + D[ruta[ruta.length - 2]][c]);
      ruta.pop();
      usado[c] = false;
    }
  }
  if (n > 1) explorar(0);
  return mejor;
}

/**
 * HELD-KARP (1962): programación dinámica sobre subconjuntos.
 *
 * Idea: dp[S][j] = longitud mínima de un camino que sale de 0, visita
 * exactamente las ciudades del conjunto S y termina en j (j ∈ S).
 *
 * Los subconjuntos se representan como MÁSCARAS DE BITS: la ciudad k (k ≥ 1)
 * está en S si el bit (k-1) vale 1. Ejemplo con 4 ciudades:
 *   máscara 0b101 = {1, 3}     máscara 0b111 = {1, 2, 3} (todas)
 *
 * Recurrencia:  dp[S ∪ {k}][k] = min( dp[S][j] + D[j][k] )  para j ∈ S, k ∉ S
 *
 * Memoria y tiempo: 2^(n-1) · n estados, cada uno con n transiciones.
 * Con 12 ciudades: 2048 · 12 · 12 ≈ 300.000 operaciones → instantáneo.
 */
export function heldKarp(D, cerrada) {
  const n = D.length;
  if (n === 1) return { ruta: [0], km: 0 };

  const NUM_MASCARAS = 1 << (n - 1);   // 2^(n-1) subconjuntos posibles
  const TODAS = NUM_MASCARAS - 1;      // máscara con todos los bits a 1
  const idx = (mascara, j) => mascara * n + j; // tabla 2D aplanada en 1D

  // Typed arrays: más rápidos y compactos que arrays normales para números.
  const dp = new Float64Array(NUM_MASCARAS * n).fill(Infinity);
  const anterior = new Int8Array(NUM_MASCARAS * n).fill(-1); // para reconstruir

  // Caso base: ir directamente de 0 a j.
  for (let j = 1; j < n; j++) dp[idx(1 << (j - 1), j)] = D[0][j];

  // Recorremos las máscaras en orden creciente: así cualquier subconjunto
  // se procesa antes que los conjuntos más grandes que lo contienen.
  for (let mascara = 1; mascara < NUM_MASCARAS; mascara++) {
    for (let j = 1; j < n; j++) {
      if (!(mascara & (1 << (j - 1)))) continue;    // j debe estar en S
      const actual = dp[idx(mascara, j)];
      if (actual === Infinity) continue;
      for (let k = 1; k < n; k++) {
        const bitK = 1 << (k - 1);
        if (mascara & bitK) continue;               // k no debe estar en S
        const nueva = mascara | bitK;
        const candidato = actual + D[j][k];
        if (candidato < dp[idx(nueva, k)]) {
          dp[idx(nueva, k)] = candidato;
          anterior[idx(nueva, k)] = j;
        }
      }
    }
  }

  // Elegimos la mejor ciudad final (sumando la vuelta a 0 si es cerrada).
  let mejorKm = Infinity;
  let ultima = -1;
  for (let j = 1; j < n; j++) {
    const km = dp[idx(TODAS, j)] + (cerrada ? D[j][0] : 0);
    if (km < mejorKm) { mejorKm = km; ultima = j; }
  }

  // Reconstrucción hacia atrás siguiendo los "anterior".
  const ruta = [];
  let mascara = TODAS;
  let j = ultima;
  while (j > 0) {
    ruta.push(j);
    const prev = anterior[idx(mascara, j)];
    mascara ^= 1 << (j - 1); // quitamos j del conjunto (XOR)
    j = prev;
  }
  ruta.push(0);
  return { ruta: ruta.reverse(), km: mejorKm };
}

/**
 * VECINO MÁS CERCANO: algoritmo voraz (greedy). Desde la ciudad actual,
 * ve siempre a la ciudad no visitada más próxima. Es lo que hace casi todo
 * el mundo de forma intuitiva… y no siempre da la ruta óptima.
 */
export function vecinoMasCercano(D) {
  const n = D.length;
  const visitada = new Array(n).fill(false);
  const ruta = [0];
  visitada[0] = true;
  let actual = 0;
  while (ruta.length < n) {
    let mejor = -1;
    for (let k = 0; k < n; k++) {
      if (!visitada[k] && (mejor === -1 || D[actual][k] < D[actual][mejor])) mejor = k;
    }
    visitada[mejor] = true;
    ruta.push(mejor);
    actual = mejor;
  }
  return ruta;
}
