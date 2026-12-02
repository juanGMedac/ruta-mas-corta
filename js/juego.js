/**
 * juego.js
 * ----------------------------------------------------------------------------
 * MODELO del juego: reglas y estado de una partida. No sabe nada del DOM
 * (no hay document ni eventos aquí), así se puede probar y reutilizar.
 * La vista (mapa.js) y el controlador (main.js) se apoyan en este módulo.
 */
import { proyectar, distanciaPlana, distanciaHaversine } from './geo.js';
import { matrizDistancias, longitudRuta, heldKarp, vecinoMasCercano } from './tsp.js';

/** Separación mínima entre ciudades en unidades del mapa, para que no se pisen. */
const SEPARACION_MINIMA = 36;

/** Baraja un array (algoritmo de Fisher-Yates) sin modificar el original. */
function barajar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Elige n ciudades al azar que estén suficientemente separadas en el mapa.
 * @param {Array} catalogo        Todas las ciudades disponibles
 * @param {number} n              Cuántas elegir
 * @param {string} [nombreSalida] Si se indica, esa ciudad será la primera
 */
export function seleccionarCiudades(catalogo, n, nombreSalida) {
  const separadas = (a, b) => {
    const pa = proyectar(a.lat, a.lon);
    const pb = proyectar(b.lat, b.lon);
    return Math.hypot(pa.x - pb.x, pa.y - pb.y) >= SEPARACION_MINIMA;
  };

  for (let intento = 0; intento < 400; intento++) {
    const elegidas = [];
    const salida = catalogo.find((c) => c.nombre === nombreSalida);
    if (salida) elegidas.push(salida);
    for (const c of barajar(catalogo)) {
      if (elegidas.length === n) break;
      if (!elegidas.includes(c) && elegidas.every((e) => separadas(e, c))) elegidas.push(c);
    }
    if (elegidas.length === n) return elegidas;
  }
  return catalogo.slice(0, n); // plan B (no debería ocurrir)
}

/**
 * Una partida: un conjunto de ciudades y la ruta que va construyendo el jugador.
 */
export class Partida {
  /**
   * @param {Array} ciudades La primera (índice 0) es la de salida
   * @param {{cerrada: boolean, modo: 'mapa'|'globo'}} opciones
   */
  constructor(ciudades, { cerrada = true, modo = 'mapa' } = {}) {
    this.ciudades = ciudades;
    this.cerrada = cerrada;
    this.modo = modo;
    const fn = modo === 'globo' ? distanciaHaversine : distanciaPlana;
    this.D = matrizDistancias(ciudades, fn);
    this.ruta = [0];          // el jugador siempre empieza en la ciudad 0
    this.terminada = false;
  }

  /** ¿Ha visitado ya todas las ciudades? */
  get completa() {
    return this.ruta.length === this.ciudades.length;
  }

  /** Km de la ruta del jugador (incluye la vuelta si ya está completa y es cerrada). */
  get km() {
    return longitudRuta(this.ruta, this.D, this.cerrada && this.completa);
  }

  /** Añade una ciudad a la ruta. Devuelve true si se ha añadido. */
  visitar(indice) {
    if (this.terminada || this.ruta.includes(indice)) return false;
    this.ruta.push(indice);
    return true;
  }

  /** Quita la última ciudad visitada (nunca la de salida). */
  deshacer() {
    if (this.terminada || this.ruta.length < 2) return false;
    this.ruta.pop();
    return true;
  }

  /** Vuelve a empezar la ruta con las mismas ciudades. */
  borrar() {
    if (!this.terminada) this.ruta = [0];
  }

  /**
   * Termina la partida y calcula la comparación con los algoritmos.
   * eficiencia = óptimo / jugador · 100  (100 % = ruta perfecta)
   */
  resolver() {
    this.terminada = true;
    const optima = heldKarp(this.D, this.cerrada);
    const voraz = vecinoMasCercano(this.D);
    const kmJugador = this.completa ? this.km : null;
    const eficiencia = kmJugador
      ? Math.min(100, Math.round((1000 * optima.km) / kmJugador) / 10)
      : 0;
    return {
      kmJugador,
      optima,
      kmVoraz: longitudRuta(voraz, this.D, this.cerrada),
      eficiencia,
    };
  }
}
