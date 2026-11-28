import { aHoraAR, diaSemana, instanteAR, mismoDiaMesSiguiente, sumarDias, type Fecha, type Minutos } from '../comun/tiempo';
import type { Configuracion } from '../configuracion/tipos';

/** Bloque horario reservable, sin información de ocupación. */
export interface Franja {
  fecha: Fecha;
  inicio: Minutos;
  duracionMin: number;
}

/** Motivo de cierre del día, o null si abre (D38, D39). */
export function motivoCierre(config: Configuracion, fecha: Fecha): string | null {
  const c = config.cerrados.find((x) => x.fecha === fecha);
  if (c) return c.motivo || 'Cerrado';
  if (!config.horarios[diaSemana(fecha)]?.abierto) return 'Cerrado';
  return null;
}

/** Franjas del día según horario, duración y desfase (D25, D40, D53). */
export function franjasDelDia(config: Configuracion, fecha: Fecha): Franja[] {
  if (motivoCierre(config, fecha)) return [];
  const h = config.horarios[diaSemana(fecha)];
  if (!h) return [];
  const dur = config.duracionMin;
  const franjas: Franja[] = [];
  for (let ini = h.desde + config.desfaseInicioMin; ini + dur <= h.hasta; ini += dur) {
    franjas.push({ fecha, inicio: ini, duracionMin: dur });
  }
  return franjas;
}

/** Indica si la franja coincide con la grilla vigente del día. */
export function esFranjaDeLaGrilla(config: Configuracion, fecha: Fecha, inicio: Minutos): boolean {
  return franjasDelDia(config, fecha).some((f) => f.inicio === inicio);
}

/**
 * Último día reservable (D56: un mes hacia adelante). Se interpreta "un mes" con la misma
 * Regla A de la hora fija: hasta el mismo día del mes siguiente (supuesto a confirmar).
 */
export function ultimaFechaReservable(ahora: number): Fecha {
  return mismoDiaMesSiguiente(aHoraAR(ahora).fecha);
}

/** Fechas reservables desde hoy hasta el horizonte, inclusive. */
export function fechasReservables(ahora: number): Fecha[] {
  const hasta = ultimaFechaReservable(ahora);
  const fechas: Fecha[] = [];
  for (let f = aHoraAR(ahora).fecha; f <= hasta; f = sumarDias(f, 1)) fechas.push(f);
  return fechas;
}

export function dentroDelHorizonte(fecha: Fecha, ahora: number): boolean {
  return fecha >= aHoraAR(ahora).fecha && fecha <= ultimaFechaReservable(ahora);
}

export function seSolapan(a: Pick<Franja, 'inicio' | 'duracionMin'>, b: Pick<Franja, 'inicio' | 'duracionMin'>): boolean {
  return a.inicio < b.inicio + b.duracionMin && b.inicio < a.inicio + a.duracionMin;
}

export function inicioMs(f: Pick<Franja, 'fecha' | 'inicio'>): number {
  return instanteAR(f.fecha, f.inicio);
}

export function finMs(f: Franja): number {
  return instanteAR(f.fecha, f.inicio + f.duracionMin);
}
