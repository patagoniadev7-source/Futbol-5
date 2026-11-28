/**
 * Violación de una regla de negocio. El mensaje está pensado para mostrarse al usuario final.
 * `codigo` permite a las capas externas (API, interfaz) reaccionar sin depender del texto.
 */
export class ErrorRegla extends Error {
  constructor(
    readonly codigo: CodigoError,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = 'ErrorRegla';
  }
}

export type CodigoError =
  | 'datos_invalidos'
  | 'dia_cerrado'
  | 'fuera_de_horario'
  | 'fuera_de_horizonte'
  | 'turno_pasado'
  | 'turno_ocupado'
  | 'limite_pendientes'
  | 'telefono_bloqueado'
  | 'transicion_invalida'
  | 'fuera_de_plazo';
