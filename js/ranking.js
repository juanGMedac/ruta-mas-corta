/**
 * ranking.js
 * ----------------------------------------------------------------------------
 * Persistencia del ranking con localStorage (Web Storage API).
 * localStorage solo guarda texto, por eso se usa JSON.stringify / JSON.parse.
 * Todo va envuelto en try/catch: en modo privado o con almacenamiento lleno
 * el navegador puede lanzar excepciones y el juego debe seguir funcionando.
 */
const CLAVE = 'interciclo-ruta-mas-corta';

export class Ranking {
  constructor() {
    this.entradas = this.#cargar();
  }

  #cargar() {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE));
      return Array.isArray(datos) ? datos : [];
    } catch {
      return [];
    }
  }

  #guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(this.entradas));
    } catch {
      /* sin almacenamiento: el ranking dura mientras la página esté abierta */
    }
  }

  /**
   * Registra un resultado. Cada equipo conserva solo su MEJOR marca
   * (a igual eficiencia, gana la partida con más ciudades).
   * @param {{equipo:string, eficiencia:number, ciudades:number}} resultado
   */
  anadir(resultado) {
    const previo = this.entradas.find((e) => e.equipo === resultado.equipo);
    const mejora = (a, b) => a.eficiencia > b.eficiencia ||
      (a.eficiencia === b.eficiencia && a.ciudades > b.ciudades);
    if (!previo) this.entradas.push(resultado);
    else if (mejora(resultado, previo)) Object.assign(previo, resultado);
    this.#guardar();
  }

  /** Las n mejores entradas, ordenadas de mayor a menor eficiencia. */
  mejores(n = 10) {
    return [...this.entradas]
      .sort((a, b) => b.eficiencia - a.eficiencia || b.ciudades - a.ciudades)
      .slice(0, n);
  }

  borrar() {
    this.entradas = [];
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      /* nada que hacer */
    }
  }
}
