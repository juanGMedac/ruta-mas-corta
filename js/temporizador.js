/**
 * temporizador.js
 * ----------------------------------------------------------------------------
 * Cuenta atrás basada en la hora real (Date.now) y no en contar "ticks":
 * setInterval no es exacto (se retrasa si la pestaña está ocupada), así que
 * calculamos el tiempo restante a partir de la hora de finalización.
 */
export class Temporizador {
  /**
   * @param {number} segundos            Duración total (0 = sin límite)
   * @param {(restante:number)=>void} alCambiar Se llama varias veces por segundo
   * @param {()=>void} alTerminar        Se llama una vez al llegar a 0
   */
  constructor(segundos, alCambiar, alTerminar) {
    this.total = segundos;
    this.restante = segundos;
    this.alCambiar = alCambiar;
    this.alTerminar = alTerminar;
    this.intervalo = null;
  }

  get ilimitado() {
    return this.total === 0;
  }

  get enMarcha() {
    return this.intervalo !== null;
  }

  iniciar() {
    if (this.enMarcha || this.ilimitado) return;
    const fin = Date.now() + this.restante * 1000;
    this.intervalo = setInterval(() => {
      this.restante = Math.max(0, (fin - Date.now()) / 1000);
      this.alCambiar(this.restante);
      if (this.restante === 0) {
        this.detener();
        this.alTerminar();
      }
    }, 200);
  }

  detener() {
    clearInterval(this.intervalo);
    this.intervalo = null;
  }

  /** Texto m:ss para mostrar en pantalla. */
  static formato(segundos) {
    const s = Math.ceil(segundos);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
}
