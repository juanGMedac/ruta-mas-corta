/**
 * geo.js
 * ----------------------------------------------------------------------------
 * Geometría del juego: cómo pasar de coordenadas geográficas (lat, lon) a
 * coordenadas del mapa SVG (x, y) y cómo medir distancias.
 *
 * Funciones puras: no tocan el DOM ni guardan estado. Se pueden probar solas.
 */

/** Ancho del mapa en unidades SVG (el viewBox del <svg> usa esta escala). */
export const ANCHO_MAPA = 1000;

/** Circunferencia del ecuador en km. En la proyección equirectangular el
 *  ecuador mide ANCHO_MAPA unidades, así que cada unidad equivale a ~40 km. */
const CIRCUNFERENCIA_ECUADOR_KM = 40075;
export const KM_POR_UNIDAD = CIRCUNFERENCIA_ECUADOR_KM / ANCHO_MAPA;

/** Radio medio de la Tierra en km. */
const RADIO_TIERRA_KM = 6371;

const aRadianes = (grados) => (grados * Math.PI) / 180;
const aGrados = (radianes) => (radianes * 180) / Math.PI;

/**
 * Proyección equirectangular (también llamada "plate carrée"):
 * la longitud se reparte uniformemente en horizontal y la latitud en vertical.
 * Es la proyección más sencilla: x e y son proporcionales a lon y lat.
 * @param {number} lat Latitud en grados (-90..90)
 * @param {number} lon Longitud en grados (-180..180)
 * @returns {{x:number, y:number}} Punto en unidades del SVG
 */
export function proyectar(lat, lon) {
  const unidadesPorGrado = ANCHO_MAPA / 360;
  return {
    x: (lon + 180) * unidadesPorGrado, // lon -180 → x 0  ·  lon 180 → x 1000
    y: (90 - lat) * unidadesPorGrado,  // lat  90 → y 0  ·  lat -90 → y 500
  };
}

/**
 * Distancia en línea recta SOBRE EL MAPA PLANO, convertida a km con la escala
 * del ecuador. Es lo que "ve" el jugador al trazar con el dedo.
 * Ojo: no es la distancia real; cuanto más lejos del ecuador, más exagera.
 */
export function distanciaPlana(a, b) {
  const pa = proyectar(a.lat, a.lon);
  const pb = proyectar(b.lat, b.lon);
  return Math.hypot(pa.x - pb.x, pa.y - pb.y) * KM_POR_UNIDAD;
}

/**
 * Distancia REAL entre dos puntos de la superficie terrestre (ortodrómica),
 * calculada con la fórmula del semiverseno (haversine).
 * https://es.wikipedia.org/wiki/Fórmula_del_semiverseno
 */
export function distanciaHaversine(a, b) {
  const dLat = aRadianes(b.lat - a.lat);
  const dLon = aRadianes(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.lat)) * Math.cos(aRadianes(b.lat)) * Math.sin(dLon / 2) ** 2;
  // Math.min(1, …) evita errores de redondeo que darían NaN en asin.
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Trazado SVG (atributo "d") de un segmento recto entre dos ciudades. */
export function segmentoRecto(a, b) {
  const pa = proyectar(a.lat, a.lon);
  const pb = proyectar(b.lat, b.lon);
  return `M${pa.x.toFixed(1)},${pa.y.toFixed(1)}L${pb.x.toFixed(1)},${pb.y.toFixed(1)}`;
}

/** Convierte lat/lon en un vector unitario 3D (x, y, z) sobre la esfera. */
function aVector3D({ lat, lon }) {
  const fi = aRadianes(lat);
  const lambda = aRadianes(lon);
  return [Math.cos(fi) * Math.cos(lambda), Math.cos(fi) * Math.sin(lambda), Math.sin(fi)];
}

/**
 * Trazado SVG del arco de círculo máximo (el camino más corto sobre la esfera)
 * entre dos ciudades. Se calcula interpolando puntos con SLERP (interpolación
 * esférica) y proyectando cada uno al mapa. En el mapa plano estos arcos se
 * ven CURVOS, aunque en el globo sean el camino más recto posible.
 *
 * Si el arco cruza el antimeridiano (longitud ±180°), el trazo saltaría de un
 * borde del mapa al otro: en ese caso se corta con un nuevo "M" (moveTo).
 */
export function arcoGranCirculo(a, b) {
  const A = aVector3D(a);
  const B = aVector3D(b);
  const productoEscalar = A[0] * B[0] + A[1] * B[1] + A[2] * B[2];
  const angulo = Math.acos(Math.max(-1, Math.min(1, productoEscalar)));
  if (angulo < 1e-9) return segmentoRecto(a, b);

  const pasos = Math.max(2, Math.ceil(angulo * 40)); // más puntos cuanto más largo
  let d = '';
  let xAnterior = null;
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    const s1 = Math.sin((1 - t) * angulo) / Math.sin(angulo);
    const s2 = Math.sin(t * angulo) / Math.sin(angulo);
    const p = [A[0] * s1 + B[0] * s2, A[1] * s1 + B[1] * s2, A[2] * s1 + B[2] * s2];
    const lat = aGrados(Math.atan2(p[2], Math.hypot(p[0], p[1])));
    const lon = aGrados(Math.atan2(p[1], p[0]));
    const { x, y } = proyectar(lat, lon);
    const salto = xAnterior === null || Math.abs(x - xAnterior) > ANCHO_MAPA / 2;
    d += `${salto ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    xAnterior = x;
  }
  return d;
}
