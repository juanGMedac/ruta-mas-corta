/**
 * ciudades.js
 * ----------------------------------------------------------------------------
 * Catálogo de ciudades del juego. Cada ciudad es un objeto literal con su
 * nombre y sus coordenadas geográficas en grados decimales:
 *   - lat: latitud  (positiva al norte del ecuador, negativa al sur)
 *   - lon: longitud (positiva al este de Greenwich, negativa al oeste)
 *
 * Object.freeze impide modificar el catálogo por accidente desde otro módulo.
 */
export const CIUDADES = Object.freeze([
  // Europa
  { nombre: 'Sevilla', lat: 37.39, lon: -5.98 },
  { nombre: 'Madrid', lat: 40.42, lon: -3.70 },
  { nombre: 'Lisboa', lat: 38.72, lon: -9.14 },
  { nombre: 'Londres', lat: 51.51, lon: -0.13 },
  { nombre: 'París', lat: 48.86, lon: 2.35 },
  { nombre: 'Berlín', lat: 52.52, lon: 13.40 },
  { nombre: 'Roma', lat: 41.90, lon: 12.50 },
  { nombre: 'Estocolmo', lat: 59.33, lon: 18.07 },
  { nombre: 'Atenas', lat: 37.98, lon: 23.73 },
  { nombre: 'Moscú', lat: 55.76, lon: 37.62 },
  { nombre: 'Estambul', lat: 41.01, lon: 28.98 },
  { nombre: 'Reikiavik', lat: 64.15, lon: -21.94 },
  // África
  { nombre: 'Casablanca', lat: 33.57, lon: -7.59 },
  { nombre: 'Dakar', lat: 14.72, lon: -17.47 },
  { nombre: 'Lagos', lat: 6.52, lon: 3.38 },
  { nombre: 'El Cairo', lat: 30.04, lon: 31.24 },
  { nombre: 'Addis Abeba', lat: 9.03, lon: 38.74 },
  { nombre: 'Nairobi', lat: -1.29, lon: 36.82 },
  { nombre: 'Kinsasa', lat: -4.44, lon: 15.27 },
  { nombre: 'Luanda', lat: -8.84, lon: 13.23 },
  { nombre: 'Johannesburgo', lat: -26.20, lon: 28.05 },
  { nombre: 'Ciudad del Cabo', lat: -33.92, lon: 18.42 },
  { nombre: 'Antananarivo', lat: -18.88, lon: 47.51 },
  // Asia
  { nombre: 'Riad', lat: 24.71, lon: 46.68 },
  { nombre: 'Dubái', lat: 25.20, lon: 55.27 },
  { nombre: 'Teherán', lat: 35.69, lon: 51.39 },
  { nombre: 'Karachi', lat: 24.86, lon: 67.01 },
  { nombre: 'Delhi', lat: 28.61, lon: 77.21 },
  { nombre: 'Bombay', lat: 19.08, lon: 72.88 },
  { nombre: 'Calcuta', lat: 22.57, lon: 88.36 },
  { nombre: 'Almaty', lat: 43.24, lon: 76.89 },
  { nombre: 'Novosibirsk', lat: 55.01, lon: 82.93 },
  { nombre: 'Ulán Bator', lat: 47.89, lon: 106.91 },
  { nombre: 'Pekín', lat: 39.90, lon: 116.41 },
  { nombre: 'Shanghái', lat: 31.23, lon: 121.47 },
  { nombre: 'Hong Kong', lat: 22.32, lon: 114.17 },
  { nombre: 'Seúl', lat: 37.57, lon: 126.98 },
  { nombre: 'Tokio', lat: 35.68, lon: 139.69 },
  { nombre: 'Vladivostok', lat: 43.12, lon: 131.89 },
  { nombre: 'Bangkok', lat: 13.76, lon: 100.50 },
  { nombre: 'Singapur', lat: 1.35, lon: 103.82 },
  { nombre: 'Yakarta', lat: -6.21, lon: 106.85 },
  { nombre: 'Manila', lat: 14.60, lon: 120.98 },
  // Oceanía
  { nombre: 'Perth', lat: -31.95, lon: 115.86 },
  { nombre: 'Sídney', lat: -33.87, lon: 151.21 },
  { nombre: 'Melbourne', lat: -37.81, lon: 144.96 },
  { nombre: 'Auckland', lat: -36.85, lon: 174.76 },
  { nombre: 'Honolulu', lat: 21.31, lon: -157.86 },
  // América
  { nombre: 'Anchorage', lat: 61.22, lon: -149.90 },
  { nombre: 'Vancouver', lat: 49.28, lon: -123.12 },
  { nombre: 'Los Ángeles', lat: 34.05, lon: -118.24 },
  { nombre: 'Denver', lat: 39.74, lon: -104.99 },
  { nombre: 'Chicago', lat: 41.88, lon: -87.63 },
  { nombre: 'Toronto', lat: 43.65, lon: -79.38 },
  { nombre: 'Montreal', lat: 45.50, lon: -73.57 },
  { nombre: 'Nueva York', lat: 40.71, lon: -74.01 },
  { nombre: 'Miami', lat: 25.76, lon: -80.19 },
  { nombre: 'La Habana', lat: 23.11, lon: -82.37 },
  { nombre: 'Ciudad de México', lat: 19.43, lon: -99.13 },
  { nombre: 'Panamá', lat: 8.98, lon: -79.52 },
  { nombre: 'Bogotá', lat: 4.71, lon: -74.07 },
  { nombre: 'Caracas', lat: 10.48, lon: -66.90 },
  { nombre: 'Quito', lat: -0.18, lon: -78.47 },
  { nombre: 'Lima', lat: -12.05, lon: -77.04 },
  { nombre: 'Santiago de Chile', lat: -33.45, lon: -70.67 },
  { nombre: 'Buenos Aires', lat: -34.60, lon: -58.38 },
  { nombre: 'São Paulo', lat: -23.55, lon: -46.63 },
  { nombre: 'Río de Janeiro', lat: -22.91, lon: -43.17 },
  { nombre: 'Nuuk', lat: 64.18, lon: -51.72 },
  { nombre: 'Ushuaia', lat: -54.80, lon: -68.30 },
]);
