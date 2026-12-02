/**
 * main.js
 * ----------------------------------------------------------------------------
 * CONTROLADOR: punto de entrada de la aplicación. Conecta el modelo
 * (juego.js), la vista (mapa.js) y la interfaz HTML: lee las opciones,
 * escucha los eventos del usuario y actualiza la pantalla.
 *
 * Arquitectura (patrón Modelo-Vista-Controlador simplificado):
 *
 *   ciudades.js ─┐
 *   geo.js ──────┼─► juego.js (Partida) ──┐
 *   tsp.js ──────┘                        ├─► main.js ◄── eventos del usuario
 *   mapa.js (VistaMapa) ──────────────────┤
 *   temporizador.js · ranking.js ─────────┘
 */
import { CIUDADES } from './datos/ciudades.js';
import { Partida, seleccionarCiudades } from './juego.js';
import { VistaMapa } from './mapa.js';
import { Temporizador } from './temporizador.js';
import { Ranking } from './ranking.js';
import { proyectar } from './geo.js';

/** Radio (en unidades del mapa) para "tocar" una ciudad con el trazo. */
const RADIO_CAPTURA = 17;

// ---------------------------------------------------------------- Referencias al DOM
const $ = (id) => document.getElementById(id);
const ui = {
  svg: $('mapa'),
  equipo: $('equipo'),
  numCiudades: $('num-ciudades'),
  tiempo: $('tiempo'),
  salida: $('salida'),
  modo: $('modo'),
  volver: $('volver'),
  aviso: $('aviso'),
  avisoTexto: $('aviso-texto'),
  kmEnVivo: $('km-en-vivo'),
  visitadas: $('visitadas'),
  reloj: $('reloj'),
  btnNueva: $('btn-nueva'),
  btnRepetir: $('btn-repetir'),
  btnDeshacer: $('btn-deshacer'),
  btnBorrar: $('btn-borrar'),
  btnComprobar: $('btn-comprobar'),
  btnPantalla: $('btn-pantalla'),
  btnBorrarRanking: $('btn-borrar-ranking'),
  resJugador: $('res-jugador'),
  resOptima: $('res-optima'),
  resVoraz: $('res-voraz'),
  resEficiencia: $('res-eficiencia'),
  mensaje: $('mensaje'),
  listaRanking: $('lista-ranking'),
  nota: $('nota'),
};

// ---------------------------------------------------------------- Estado de la aplicación
const vista = new VistaMapa(ui.svg);
const ranking = new Ranking();
let partida = null;
let temporizador = null;
let dibujando = false;

// Formateadores reutilizables (Intl): separador de miles y coma decimal españoles.
const fmtKm = (km) => `${Math.round(km).toLocaleString('es-ES')} km`;
const fmtPct = (p) => `${p.toLocaleString('es-ES')} %`;

// ---------------------------------------------------------------- Ciclo de partida
/**
 * Prepara una partida nueva.
 * @param {boolean} mismasCiudades true para repetir el mismo reto
 */
function nuevaPartida(mismasCiudades = false) {
  const ciudades = mismasCiudades && partida
    ? partida.ciudades
    : seleccionarCiudades(CIUDADES, Number(ui.numCiudades.value), ui.salida.value);

  partida = new Partida(ciudades, { cerrada: ui.volver.checked, modo: ui.modo.value });

  temporizador?.detener();
  temporizador = new Temporizador(Number(ui.tiempo.value), pintarReloj, () => finalizar(true));

  vista.limpiar();
  ['resJugador', 'resOptima', 'resVoraz', 'resEficiencia'].forEach((k) => (ui[k].textContent = '–'));
  ui.mensaje.textContent = 'Empieza a trazar en la ciudad marcada con el anillo.';
  ui.nota.textContent = partida.modo === 'globo'
    ? 'Modo globo: distancias reales sobre la esfera (fórmula del semiverseno). Las rutas se ven curvas en el mapa plano.'
    : 'Modo mapa: km medidos en línea recta sobre el mapa, con la escala del ecuador.';
  mostrarAviso(partida.cerrada
    ? 'Pasa por todas las ciudades y vuelve al origen'
    : 'Pasa por todas las ciudades empezando en el anillo');
  actualizar();
}

/** Refresca mapa y marcador a partir del estado de la partida. */
function actualizar() {
  const { ciudades, ruta, cerrada, modo, completa, terminada } = partida;
  vista.dibujarCiudades(ciudades, ruta);
  vista.dibujarRutaJugador(VistaMapa.trazadoRuta(ciudades, ruta, cerrada && completa, modo));
  ui.kmEnVivo.textContent = fmtKm(partida.km);
  ui.visitadas.textContent = `${ruta.length} / ${ciudades.length}`;
  ui.btnComprobar.disabled = !completa || terminada;
  ui.btnDeshacer.disabled = ruta.length < 2 || terminada;
  ui.btnBorrar.disabled = terminada;
  pintarReloj(temporizador.restante);
}

function pintarReloj(restante) {
  if (temporizador.ilimitado) {
    ui.reloj.textContent = '∞';
    ui.reloj.classList.remove('poco-tiempo');
    return;
  }
  ui.reloj.textContent = Temporizador.formato(restante);
  ui.reloj.classList.toggle('poco-tiempo', restante <= 10);
}

/**
 * Cierra la partida: calcula la ruta óptima, muestra la comparación
 * y apunta el resultado en el ranking.
 * @param {boolean} porTiempo true si se ha agotado el tiempo
 */
function finalizar(porTiempo = false) {
  if (partida.terminada) return;
  temporizador.detener();
  dibujando = false;
  vista.terminarTrazo();

  const r = partida.resolver();
  vista.dibujarRutaOptima(
    VistaMapa.trazadoRuta(partida.ciudades, r.optima.ruta, partida.cerrada, partida.modo));
  ui.resOptima.textContent = fmtKm(r.optima.km);
  ui.resVoraz.textContent = fmtKm(r.kmVoraz);

  if (r.kmJugador === null) {
    ui.resJugador.textContent = 'Incompleta';
    ui.resEficiencia.textContent = '0';
    ui.mensaje.textContent = '¡Tiempo agotado! Mira en azul la ruta del algoritmo.';
    mostrarAviso('¡Tiempo agotado!');
  } else {
    const exceso = r.kmJugador - r.optima.km;
    ui.resJugador.textContent = fmtKm(r.kmJugador);
    ui.resEficiencia.textContent = fmtPct(r.eficiencia);
    ui.mensaje.textContent = mensajeResultado(r.eficiencia, exceso);
    mostrarAviso(exceso < 1 ? '¡Ruta perfecta!' : `${fmtPct(r.eficiencia)} de eficiencia`);
    setTimeout(ocultarAviso, 2200);
    ranking.anadir({
      equipo: ui.equipo.value.trim() || 'Equipo sin nombre',
      eficiencia: r.eficiencia,
      ciudades: partida.ciudades.length,
    });
    pintarRanking();
  }
  if (porTiempo) ui.mensaje.textContent += ' (tiempo agotado)';
  actualizar();
}

function mensajeResultado(eficiencia, exceso) {
  if (exceso < 1) return '¡Perfecto! Has igualado al algoritmo.';
  if (eficiencia >= 95) return `¡Casi perfecto! Solo ${fmtKm(exceso)} de más.`;
  if (eficiencia >= 85) return `Buena ruta: ${fmtKm(exceso)} más que el óptimo.`;
  return `Te has desviado ${fmtKm(exceso)}. ¡Fíjate en la ruta azul!`;
}

// ---------------------------------------------------------------- Aviso superpuesto
function mostrarAviso(texto) {
  ui.avisoTexto.textContent = texto;
  ui.aviso.hidden = false;
}
function ocultarAviso() {
  ui.aviso.hidden = true;
}

// ---------------------------------------------------------------- Ranking
function pintarRanking() {
  const mejores = ranking.mejores(10);
  ui.listaRanking.replaceChildren(); // vacía la lista
  if (mejores.length === 0) {
    const li = document.createElement('li');
    li.className = 'vacio';
    li.textContent = 'Aún no hay equipos. ¡Escribid vuestro nombre y a trazar!';
    ui.listaRanking.append(li);
    return;
  }
  // textContent (y no innerHTML) para que un nombre como "<b>" no se interprete.
  for (const e of mejores) {
    const li = document.createElement('li');
    const nombre = document.createElement('span');
    const marca = document.createElement('span');
    nombre.textContent = e.equipo;
    marca.textContent = `${fmtPct(e.eficiencia)} · ${e.ciudades} ciud.`;
    li.append(nombre, marca);
    ui.listaRanking.append(li);
  }
}

// ---------------------------------------------------------------- Trazado (Pointer Events)
/**
 * Pointer Events unifica ratón, dedo y lápiz en una sola API.
 * Cada punto del trazo se comprueba contra las ciudades no visitadas:
 * si está a menos de RADIO_CAPTURA, la ciudad se añade a la ruta.
 */
function comprobarCiudad(p) {
  partida.ciudades.forEach((c, i) => {
    const { x, y } = proyectar(c.lat, c.lon);
    if (Math.hypot(x - p.x, y - p.y) < RADIO_CAPTURA && partida.visitar(i)) {
      actualizar();
      if (partida.completa) ui.mensaje.textContent = '¡Ruta completa! Pulsa Comprobar.';
    }
  });
}

ui.svg.addEventListener('pointerdown', (e) => {
  if (partida.terminada) return;
  e.preventDefault();
  ui.svg.setPointerCapture(e.pointerId); // seguimos recibiendo eventos aunque salga del SVG
  ocultarAviso();
  temporizador.iniciar();
  dibujando = true;
  const p = vista.coordenadas(e);
  vista.empezarTrazo(p);
  comprobarCiudad(p);
});

ui.svg.addEventListener('pointermove', (e) => {
  if (!dibujando) return;
  // getCoalescedEvents devuelve los puntos intermedios que el navegador agrupó:
  // con trazos rápidos evita "saltarse" una ciudad.
  const eventos = e.getCoalescedEvents?.() ?? [e];
  for (const ev of eventos) {
    const p = vista.coordenadas(ev);
    vista.continuarTrazo(p);
    comprobarCiudad(p);
  }
});

const soltar = () => {
  dibujando = false;
  vista.terminarTrazo();
};
ui.svg.addEventListener('pointerup', soltar);
ui.svg.addEventListener('pointercancel', soltar);

// ---------------------------------------------------------------- Botones y opciones
ui.btnNueva.addEventListener('click', () => nuevaPartida(false));
ui.btnRepetir.addEventListener('click', () => nuevaPartida(true));
ui.btnComprobar.addEventListener('click', () => finalizar(false));
ui.btnDeshacer.addEventListener('click', () => {
  if (partida.deshacer()) { vista.limpiarTinta(); actualizar(); }
});
ui.btnBorrar.addEventListener('click', () => {
  partida.borrar();
  vista.limpiarTinta();
  actualizar();
});

// Cambiar una opción de la partida genera un reto nuevo.
for (const control of [ui.numCiudades, ui.salida, ui.modo, ui.volver]) {
  control.addEventListener('change', () => nuevaPartida(false));
}
// El tiempo se puede cambiar sin perder las ciudades si aún no se ha empezado.
ui.tiempo.addEventListener('change', () => {
  if (!temporizador.enMarcha && !partida.terminada) {
    temporizador = new Temporizador(Number(ui.tiempo.value), pintarReloj, () => finalizar(true));
    pintarReloj(temporizador.restante);
  }
});

ui.btnPantalla.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    /* el navegador puede no permitirlo: no es grave */
  }
});

// Borrado del ranking con doble pulsación (sin usar confirm()).
let confirmarBorrado = false;
ui.btnBorrarRanking.addEventListener('click', () => {
  if (!confirmarBorrado) {
    confirmarBorrado = true;
    ui.btnBorrarRanking.textContent = '¿Seguro? Pulsa otra vez';
    setTimeout(() => {
      confirmarBorrado = false;
      ui.btnBorrarRanking.textContent = 'Borrar ranking';
    }, 3000);
    return;
  }
  confirmarBorrado = false;
  ui.btnBorrarRanking.textContent = 'Borrar ranking';
  ranking.borrar();
  pintarRanking();
});

// ---------------------------------------------------------------- Arranque
pintarRanking();
nuevaPartida();
