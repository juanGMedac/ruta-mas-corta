/**
 * generar-mapa.mjs
 * ----------------------------------------------------------------------------
 * Script de Node.js que genera js/datos/mapa.js a partir de los datos
 * geográficos libres del paquete "world-atlas" (Natural Earth, dominio público).
 *
 * No hace falta ejecutarlo para jugar: el fichero ya viene generado.
 * Sirve para ver cómo se pasa de datos geográficos (TopoJSON) a trazados SVG.
 *
 * Uso (desde la carpeta herramientas/):
 *   npm install
 *   node generar-mapa.mjs
 */
import fs from 'node:fs';
import { feature, mesh } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';

const ANCHO = 1000; // Debe coincidir con ANCHO_MAPA de js/geo.js

// Proyección equirectangular: x proporcional a la longitud, y a la latitud.
// scale = ANCHO / 2π hace que 360° de longitud ocupen exactamente ANCHO unidades.
const proyeccion = geoEquirectangular()
  .scale(ANCHO / (2 * Math.PI))
  .translate([ANCHO / 2, ANCHO / 4]);

// geoPath convierte geometrías GeoJSON en el atributo "d" de un <path> SVG.
// digits(1) redondea a 1 decimal para que el fichero pese menos.
const trazador = geoPath(proyeccion).digits(1);

const leer = (ruta) => JSON.parse(fs.readFileSync(new URL(ruta, import.meta.url)));
const tierra = leer('./node_modules/world-atlas/land-110m.json');
const paises = leer('./node_modules/world-atlas/countries-110m.json');

// Tierra firme: un único path con todos los continentes.
const dTierra = trazador(feature(tierra, tierra.objects.land));
// Fronteras: solo los bordes compartidos entre dos países (a !== b).
const dFronteras = trazador(mesh(paises, paises.objects.countries, (a, b) => a !== b));

const salida = `// Fichero GENERADO por herramientas/generar-mapa.mjs. No editar a mano.
// Datos: Natural Earth (dominio público) vía el paquete npm "world-atlas".
export const TIERRA = ${JSON.stringify(dTierra)};
export const FRONTERAS = ${JSON.stringify(dFronteras)};
`;
fs.writeFileSync(new URL('../js/datos/mapa.js', import.meta.url), salida);
console.log('Mapa generado:', (salida.length / 1024).toFixed(0), 'KB');
