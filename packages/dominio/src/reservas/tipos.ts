import type { Fecha, Minutos } from '../comun/tiempo';

export type MedioPago = 'transferencia' | 'efectivo';
/** Qué abona el cliente: la seña, el total, o el total en la cancha (último momento, D46). */
export type TipoMonto = 'sena' | 'total' | 'completo_al_llegar';
export type Origen = 'cliente' | 'dueno';

export type EstadoReserva =
  | 'pendiente'
  | 'confirmada'
  | 'liberada'
  | 'rechazada'
  | 'cancelada_cliente_a_tiempo'
  | 'cancelada_cliente_tardia'
  | 'cancelada_dueno'
  | 'completada';

/** Valores vigentes al crear la reserva (D26, RF-44). */
export interface ReglasCongeladas {
  precio: number;
  sena: number;
  ventanaCancelacionHoras: number;
}

export interface AvisoDueno {
  motivo: 'devolver_o_reprogramar' | 'sena_retenida';
  resuelto: boolean;
}

export interface Reserva {
  id: string;
  codigo: string;
  canchaId: string;
  fecha: Fecha;
  inicio: Minutos;
  duracionMin: number;
  nombre: string;
  telefono: string;
  medio: MedioPago;
  monto: TipoMonto;
  ultimoMomento: boolean;
  origen: Origen;
  estado: EstadoReserva;
  creadaEn: number;
  /** Vencimiento de la solicitud pendiente (epoch ms); null si ya no está pendiente. */
  venceEn: number | null;
  reglas: ReglasCongeladas;
  serieId: string | null;
  dispositivoId: string | null;
  aviso: AvisoDueno | null;
}

/** Reserva aún no persistida: la capa de datos asigna el id. */
export type NuevaReserva = Omit<Reserva, 'id'>;
