/**
 * mapa.js
 * ----------------------------------------------------------------------------
 * VISTA del mapa: todo lo que se dibuja dentro del <svg>.
 * Usa la API del DOM para SVG (createElementNS) y traduce las coordenadas
 * de pantalla (píxeles del ratón/dedo) a coordenadas del viewBox.
 */
import { TIERRA, FRONTERAS } from './datos/mapa.js';
import { proyectar, segmentoRecto, arcoGranCirculo, ANCHO_MAPA } from './geo.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Escapa texto antes de meterlo en HTML/SVG (evita inyección de código). */
const escapar = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class VistaMapa {
  /** @param {SVGSVGElement} svg */
  constructor(svg) {
    this.svg = svg;
    this.capas = {};
    // Orden de las capas = orden de pintado (las últimas quedan encima).
    for (const nombre of ['reticula', 'tierra', 'tinta', 'jugador', 'optima', 'ciudades']) {
      const g = document.createElementNS(SVG_NS, 'g');
      g.classList.add(`capa-${nombre}`);
      svg.appendChild(g);
      this.capas[nombre] = g;
    }
    this.#dibujarFondo();
    this.trazoActual = null;
  }

  /** Retícula de meridianos/paralelos y continentes. Se dibuja una sola vez. */
  #dibujarFondo() {
    let lineas = '';
    for (let lon = -180; lon <= 180; lon += 30) {
      const { x } = proyectar(0, lon);
      lineas += `<line x1="${x}" y1="0" x2="${x}" y2="500"/>`;
    }
    for (let lat = -60; lat <= 75; lat += 15) {
      const { y } = proyectar(lat, 0);
      lineas += `<line x1="0" y1="${y}" x2="${ANCHO_MAPA}" y2="${y}"/>`;
    }
    this.capas.reticula.innerHTML = lineas;
    this.capas.tierra.innerHTML =
      `<path class="tierra" d="${TIERRA}"/><path class="fronteras" d="${FRONTERAS}"/>`;
  }

  /**
   * Dibuja las chinchetas de las ciudades.
   * @param {Array} ciudades
   * @param {number[]} ruta Índices visitados, en orden
   */
  dibujarCiudades(ciudades, ruta) {
    this.capas.ciudades.innerHTML = ciudades
      .map((c, i) => {
        const { x, y } = proyectar(c.lat, c.lon);
        const orden = ruta.indexOf(i);           // -1 si aún no se ha visitado
        const alaIzquierda = x > 880;            // etiqueta a la izquierda cerca del borde
        const clases = ['ciudad', i === 0 && 'salida', orden >= 0 && 'visitada'].filter(Boolean).join(' ');
        return `<g class="${clases}">
          <circle class="punto" cx="${x}" cy="${y}" r="${orden >= 0 ? 7 : 5.5}"/>
          ${i === 0 ? `<circle class="anillo" cx="${x}" cy="${y}" r="12"/>` : ''}
          ${orden >= 0 ? `<text class="numero" x="${x}" y="${y + 2.6}">${orden + 1}</text>` : ''}
          <text class="nombre" x="${x + (alaIzquierda ? -13 : 13)}" y="${y + 4}"
                text-anchor="${alaIzquierda ? 'end' : 'start'}">${escapar(c.nombre)}</text>
        </g>`;
      })
      .join('');
  }

  /** Trazado "d" de una ruta, con segmentos rectos o arcos de círculo máximo. */
  static trazadoRuta(ciudades, ruta, cerrada, modo) {
    const tramo = modo === 'globo' ? arcoGranCirculo : segmentoRecto;
    let d = '';
    for (let i = 1; i < ruta.length; i++) d += tramo(ciudades[ruta[i - 1]], ciudades[ruta[i]]);
    if (cerrada && ruta.length > 1) d += tramo(ciudades[ruta.at(-1)], ciudades[ruta[0]]);
    return d;
  }

  dibujarRutaJugador(d) {
    this.capas.jugador.innerHTML = `<path class="ruta-jugador" d="${d}"/>`;
  }

  /**
   * Ruta óptima animada. Truco: pathLength="1" normaliza la longitud del path,
   * y animando stroke-dashoffset de 1 a 0 la línea "se va dibujando" (ver CSS).
   */
  dibujarRutaOptima(d) {
    this.capas.optima.innerHTML = `<path class="ruta-optima" pathLength="1" d="${d}"/>`;
    // Doble requestAnimationFrame: asegura que el navegador pinta el estado
    // inicial antes de añadir la clase que dispara la transición CSS.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => this.capas.optima.firstChild?.classList.add('animar')));
  }

  /** Borra tinta, ruta del jugador y ruta óptima. */
  limpiar() {
    this.capas.tinta.innerHTML = '';
    this.capas.jugador.innerHTML = '';
    this.capas.optima.innerHTML = '';
  }

  limpiarTinta() {
    this.capas.tinta.innerHTML = '';
  }

  /**
   * Convierte la posición de un evento de puntero (píxeles de pantalla) en
   * coordenadas del viewBox, aunque el SVG esté escalado a cualquier tamaño.
   */
  coordenadas(evento) {
    const punto = new DOMPoint(evento.clientX, evento.clientY);
    return punto.matrixTransform(this.svg.getScreenCTM().inverse());
  }

  /** Empieza un trazo a mano alzada en el punto p. */
  empezarTrazo(p) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.classList.add('tinta');
    this.capas.tinta.appendChild(path);
    this.trazoActual = { path, d: `M${p.x.toFixed(1)},${p.y.toFixed(1)}` };
    path.setAttribute('d', this.trazoActual.d);
  }

  /** Alarga el trazo actual hasta el punto p. */
  continuarTrazo(p) {
    if (!this.trazoActual) return;
    this.trazoActual.d += `L${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    this.trazoActual.path.setAttribute('d', this.trazoActual.d);
  }

  terminarTrazo() {
    this.trazoActual = null;
  }
}
