import { ErrorRegla } from '../comun/errores';
import type { EstadoReserva } from './tipos';

/** Estados que bloquean el horario (RF-06). Deben coincidir con la restricción de la base de datos. */
export const ESTADOS_QUE_OCUPAN: readonly EstadoReserva[] = ['pendiente', 'confirmada', 'completada'];

export function ocupaHorario(estado: EstadoReserva): boolean {
  return ESTADOS_QUE_OCUPAN.includes(estado);
}

export function estaActiva(estado: EstadoReserva): boolean {
  return estado === 'pendiente' || estado === 'confirmada';
}

/** Eventos que mueven una reserva entre estados (sección 10 de los requisitos). */
export type Evento =
  | 'confirmar'
  | 'rechazar'
  | 'vencer_plazo'
  | 'autoconfirmar'
  | 'cancelar_cliente_a_tiempo'
  | 'cancelar_cliente_tardia'
  | 'cancelar_dueno'
  | 'completar'
  | 'reconfirmar_liberada';

const TRANSICIONES: Record<Evento, { desde: readonly EstadoReserva[]; hacia: EstadoReserva }> = {
  confirmar: { desde: ['pendiente'], hacia: 'confirmada' },
  rechazar: { desde: ['pendiente'], hacia: 'rechazada' },
  vencer_plazo: { desde: ['pendiente'], hacia: 'liberada' },
  autoconfirmar: { desde: ['pendiente'], hacia: 'confirmada' },
  cancelar_cliente_a_tiempo: { desde: ['pendiente', 'confirmada'], hacia: 'cancelada_cliente_a_tiempo' },
  cancelar_cliente_tardia: { desde: ['pendiente', 'confirmada'], hacia: 'cancelada_cliente_tardia' },
  cancelar_dueno: { desde: ['pendiente', 'confirmada'], hacia: 'cancelada_dueno' },
  completar: { desde: ['confirmada'], hacia: 'completada' },
  reconfirmar_liberada: { desde: ['liberada'], hacia: 'confirmada' }, // RF-35 [PROP]
};

export function puedeTransicionar(estado: EstadoReserva, evento: Evento): boolean {
  return TRANSICIONES[evento].desde.includes(estado);
}

/** Devuelve el estado destino o lanza si la transición no está permitida. */
export function transicionar(estado: EstadoReserva, evento: Evento): EstadoReserva {
  if (!puedeTransicionar(estado, evento))
    throw new ErrorRegla('transicion_invalida', `No se puede ${evento.replace(/_/g, ' ')} una reserva en estado ${estado}.`);
  return TRANSICIONES[evento].hacia;
}
