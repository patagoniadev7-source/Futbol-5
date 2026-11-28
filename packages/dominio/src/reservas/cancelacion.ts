import { ErrorRegla } from '../comun/errores';
import { MS_HORA } from '../comun/tiempo';
import { inicioMs } from '../turnos/grilla';
import { transicionar } from './estados';
import type { AvisoDueno, EstadoReserva, Reserva } from './tipos';

/** D4: a tiempo si faltan al menos N horas (las vigentes al reservar, D26). */
export function cancelacionATiempo(r: Pick<Reserva, 'fecha' | 'inicio' | 'reglas'>, ahora: number): boolean {
  return ahora <= inicioMs(r) - r.reglas.ventanaCancelacionHoras * MS_HORA;
}

export interface ResultadoCancelacion {
  estado: EstadoReserva;
  aviso: AvisoDueno | null;
  aTiempo: boolean;
}

/** RF-10, RF-11, D12, D52. Una pendiente nunca fue confirmada: no genera aviso de devolución. */
export function cancelarPorCliente(r: Reserva, ahora: number): ResultadoCancelacion {
  if (inicioMs(r) <= ahora) throw new ErrorRegla('fuera_de_plazo', 'El turno ya comenzó.');
  const aTiempo = cancelacionATiempo(r, ahora);
  const estado = transicionar(r.estado, aTiempo ? 'cancelar_cliente_a_tiempo' : 'cancelar_cliente_tardia');
  const aviso: AvisoDueno | null =
    r.estado === 'confirmada'
      ? aTiempo
        ? { motivo: 'devolver_o_reprogramar', resuelto: false }
        : { motivo: 'sena_retenida', resuelto: true }
      : null;
  return { estado, aviso, aTiempo };
}

/** D12: si cancela el dueño una reserva de un cliente, queda aviso para devolver o reprogramar. */
export function cancelarPorDueno(r: Reserva): ResultadoCancelacion {
  const estado = transicionar(r.estado, 'cancelar_dueno');
  const aviso: AvisoDueno | null = r.origen === 'cliente' ? { motivo: 'devolver_o_reprogramar', resuelto: false } : null;
  return { estado, aviso, aTiempo: true };
}
