import { MS_HORA, aHoraAR, diaSemana, instanteAR, mismoDiaMesSiguiente, sumarDias, type Fecha, type Minutos } from '../comun/tiempo';
import type { Configuracion } from '../configuracion/tipos';
import { motivoCierre, seSolapan, type Franja } from '../turnos/grilla';

/** D50, Regla A: de la fecha al mismo día del mes siguiente, cada 7 días. */
export function fechasDelPeriodo(desde: Fecha): Fecha[] {
  const hasta = mismoDiaMesSiguiente(desde);
  const fechas: Fecha[] = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 7)) fechas.push(f);
  return fechas;
}

/** Primera fecha con ese día de semana cuyo horario todavía no pasó. */
export function primeraFecha(diaSem: number, inicio: Minutos, ahora: number): Fecha {
  const hoy = aHoraAR(ahora).fecha;
  for (let i = 0; i < 8; i++) {
    const f = sumarDias(hoy, i);
    if (diaSemana(f) === diaSem && instanteAR(f, inicio) > ahora) return f;
  }
  return sumarDias(hoy, 7);
}

/** D50: la renovación se pide hasta el día anterior a la primera fecha del período siguiente. */
export function limiteRenovacion(ultimaFechaDelPeriodo: Fecha): Fecha {
  return sumarDias(ultimaFechaDelPeriodo, 6);
}

export function primeraFechaSiguientePeriodo(ultimaFechaDelPeriodo: Fecha): Fecha {
  return sumarDias(ultimaFechaDelPeriodo, 7);
}

/** D44: cada fecha semanal debe confirmarse hasta N horas antes del turno. */
export function vencimientoSemanal(config: Configuracion, franja: Pick<Franja, 'fecha' | 'inicio'>, ahora: number): number {
  return Math.max(ahora, instanteAR(franja.fecha, franja.inicio) - config.limiteHoraFijaHoras * MS_HORA);
}

export interface PlanSerie {
  reservables: Fecha[];
  omitidas: { fecha: Fecha; motivo: 'ocupada' | 'cerrada' | 'pasada' }[];
}

/**
 * RF-34, RF-45: al aprobar una serie, separa las fechas que se pueden reservar de las que se omiten.
 * Una reserva previa tiene prioridad (D37) y los días cerrados se saltean (D38).
 */
export function planificarSerie(
  config: Configuracion,
  serie: { inicio: Minutos; duracionMin: number; fechas: readonly Fecha[] },
  ocupadas: readonly Franja[],
  ahora: number,
): PlanSerie {
  const plan: PlanSerie = { reservables: [], omitidas: [] };
  for (const fecha of serie.fechas) {
    const franja: Franja = { fecha, inicio: serie.inicio, duracionMin: serie.duracionMin };
    if (motivoCierre(config, fecha)) plan.omitidas.push({ fecha, motivo: 'cerrada' });
    else if (instanteAR(fecha, serie.inicio) <= ahora) plan.omitidas.push({ fecha, motivo: 'pasada' });
    else if (ocupadas.some((o) => o.fecha === fecha && seSolapan(o, franja))) plan.omitidas.push({ fecha, motivo: 'ocupada' });
    else plan.reservables.push(fecha);
  }
  return plan;
}
