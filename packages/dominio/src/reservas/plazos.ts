import { finMs } from '../turnos/grilla';
import type { Evento } from './estados';
import type { Reserva } from './tipos';

/**
 * Motor de plazos (RF-40, RF-41, RF-42). Función pura: dado el estado guardado y la hora,
 * indica qué evento automático corresponde, o null. Es idempotente por construcción (RNF-10):
 * una vez aplicado, la reserva deja de cumplir la condición.
 */
export function eventoAutomatico(r: Reserva, ahora: number): Evento | null {
  if (r.estado === 'pendiente' && r.venceEn !== null && ahora >= r.venceEn)
    return r.ultimoMomento ? 'autoconfirmar' : 'vencer_plazo';
  if (r.estado === 'confirmada' && ahora >= finMs(r)) return 'completar';
  return null;
}

/**
 * Estado visible en este instante, aunque la tarea programada aún no haya consolidado el cambio.
 * Así la disponibilidad nunca depende de que un proceso en segundo plano haya corrido a tiempo.
 */
export function estadoEfectivo(r: Reserva, ahora: number): Reserva['estado'] {
  const e = eventoAutomatico(r, ahora);
  if (e === 'vencer_plazo') return 'liberada';
  if (e === 'autoconfirmar') return 'confirmada';
  if (e === 'completar') return 'completada';
  return r.estado;
}
