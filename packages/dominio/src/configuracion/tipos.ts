import type { Fecha, Minutos } from '../comun/tiempo';

export interface HorarioDia {
  abierto: boolean;
  desde: Minutos;
  /** 1440 = 24:00. */
  hasta: Minutos;
}

/** Día cerrado, feriado o suspendido (D38, D39). */
export interface DiaCerrado {
  fecha: Fecha;
  motivo: string;
}

/**
 * Parámetros que el dueño configura por cancha (sección 5 de los requisitos).
 * Los datos bancarios viven aparte porque tienen reglas de seguridad propias (D48).
 */
export interface Configuracion {
  duracionMin: number; // D25, D53
  desfaseInicioMin: number; // D40: 0 = en punto
  /** Índice 0 = domingo ... 6 = sábado. */
  horarios: readonly [HorarioDia, HorarioDia, HorarioDia, HorarioDia, HorarioDia, HorarioDia, HorarioDia];
  cerrados: readonly DiaCerrado[];
  precio: number; // D41
  sena: number; // D10
  ventanaCancelacionHoras: number; // D4 (valor inicial pendiente: A3)
  plazoPagoMin: number; // D20, D45
  limiteHoraFijaHoras: number; // D44, D54
  maxPendientesPorDispositivo: number; // D23
}

const diaHabil = (desde: number, hasta: number): HorarioDia => ({ abierto: true, desde: desde * 60, hasta: hasta * 60 });

/**
 * Valores por defecto. Precio, seña y ventana de cancelación son supuestos (A3) que el dueño
 * debe cargar antes de abrir las reservas.
 */
export function configuracionPorDefecto(): Configuracion {
  return {
    duracionMin: 60,
    desfaseInicioMin: 0,
    horarios: [
      diaHabil(10, 24),
      diaHabil(14, 24),
      diaHabil(14, 24),
      diaHabil(14, 24),
      diaHabil(14, 24),
      diaHabil(14, 24),
      diaHabil(10, 24),
    ],
    cerrados: [],
    precio: 0,
    sena: 0,
    ventanaCancelacionHoras: 12,
    plazoPagoMin: 60,
    limiteHoraFijaHoras: 2,
    maxPendientesPorDispositivo: 2,
  };
}

export interface DatosBancarios {
  alias: string;
  cbu: string;
  banco: string;
  titular: string;
}
