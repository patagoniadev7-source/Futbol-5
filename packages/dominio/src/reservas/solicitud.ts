import { ErrorRegla } from '../comun/errores';
import { MS_MIN, type Fecha, type Minutos } from '../comun/tiempo';
import { esTelefonoValido, normalizarTelefono } from '../clientes/telefono';
import type { Configuracion } from '../configuracion/tipos';
import { dentroDelHorizonte, esFranjaDeLaGrilla, inicioMs, motivoCierre, seSolapan, type Franja } from '../turnos/grilla';
import type { MedioPago, NuevaReserva, ReglasCongeladas, TipoMonto } from './tipos';

export interface DatosSolicitud {
  canchaId: string;
  fecha: Fecha;
  inicio: Minutos;
  nombre: string;
  telefono: string;
  medio: MedioPago;
  monto: 'sena' | 'total';
  dispositivoId: string;
}

/**
 * Lo que la capa de aplicación consulta antes de crear la solicitud. El dominio no accede a datos:
 * recibe los hechos y decide. La garantía final contra la doble reserva es la base de datos (RNF-01).
 */
export interface ContextoSolicitud {
  ahora: number;
  config: Configuracion;
  /** Reservas que hoy ocupan horario ese día en esa cancha. */
  ocupadas: readonly Franja[];
  pendientesDelDispositivo: number;
  telefonoBloqueado: boolean;
  codigo: string;
}

export function congelarReglas(config: Configuracion): ReglasCongeladas {
  return { precio: config.precio, sena: config.sena, ventanaCancelacionHoras: config.ventanaCancelacionHoras };
}

/** Último momento: el turno empieza antes de que venza el plazo de pago (glosario). */
export function esUltimoMomento(config: Configuracion, franja: Pick<Franja, 'fecha' | 'inicio'>, ahora: number): boolean {
  return inicioMs(franja) < ahora + config.plazoPagoMin * MS_MIN;
}

export function validarDatosCliente(nombre: string, telefono: string): void {
  if (nombre.trim().length < 2) throw new ErrorRegla('datos_invalidos', 'Ingrese su nombre.');
  if (!esTelefonoValido(telefono)) throw new ErrorRegla('datos_invalidos', 'Ingrese un teléfono válido, con código de área.');
}

/** Verifica que la franja exista, esté abierta, sea futura y esté libre. */
export function validarFranjaDisponible(config: Configuracion, franja: Franja, ocupadas: readonly Franja[], ahora: number): void {
  const motivo = motivoCierre(config, franja.fecha);
  if (motivo) throw new ErrorRegla('dia_cerrado', `Ese día la cancha está cerrada (${motivo}).`);
  if (!esFranjaDeLaGrilla(config, franja.fecha, franja.inicio))
    throw new ErrorRegla('fuera_de_horario', 'Ese horario no corresponde a un turno de la cancha.');
  if (inicioMs(franja) <= ahora) throw new ErrorRegla('turno_pasado', 'Ese turno ya comenzó.');
  if (ocupadas.some((o) => o.fecha === franja.fecha && seSolapan(o, franja)))
    throw new ErrorRegla('turno_ocupado', 'Ese turno ya no está disponible. Elija otro horario.');
}

/** El mensaje no revela el bloqueo para no invitar a evadirlo con otro número (RF-36). */
export function validarNoBloqueado(bloqueado: boolean): void {
  if (bloqueado) throw new ErrorRegla('telefono_bloqueado', 'No es posible reservar con este teléfono. Comuníquese con la cancha.');
}

/** RF-03 a RF-09: arma la solicitud del cliente invitado. */
export function crearSolicitud(d: DatosSolicitud, ctx: ContextoSolicitud): NuevaReserva {
  const { config, ahora } = ctx;
  validarDatosCliente(d.nombre, d.telefono);
  validarNoBloqueado(ctx.telefonoBloqueado);
  if (!dentroDelHorizonte(d.fecha, ahora))
    throw new ErrorRegla('fuera_de_horizonte', 'Solo se puede reservar hasta un mes hacia adelante.');
  const franja: Franja = { fecha: d.fecha, inicio: d.inicio, duracionMin: config.duracionMin };
  validarFranjaDisponible(config, franja, ctx.ocupadas, ahora);
  // D23, D59: máximo de pendientes por dispositivo, efectivo incluido.
  if (ctx.pendientesDelDispositivo >= config.maxPendientesPorDispositivo)
    throw new ErrorRegla(
      'limite_pendientes',
      `Ya tiene ${config.maxPendientesPorDispositivo} solicitudes pendientes. Espere a que la cancha las confirme.`,
    );

  const ultimo = esUltimoMomento(config, franja, ahora);
  const monto: TipoMonto = ultimo ? 'completo_al_llegar' : d.medio === 'efectivo' ? 'total' : d.monto;
  return {
    codigo: ctx.codigo,
    canchaId: d.canchaId,
    ...franja,
    nombre: d.nombre.trim(),
    telefono: normalizarTelefono(d.telefono),
    medio: ultimo ? 'efectivo' : d.medio,
    monto,
    ultimoMomento: ultimo,
    origen: 'cliente',
    estado: 'pendiente',
    creadaEn: ahora,
    // D20: se libera al vencer el plazo. D61: en último momento se resuelve a la hora de inicio.
    venceEn: ultimo ? inicioMs(franja) : ahora + config.plazoPagoMin * MS_MIN,
    reglas: congelarReglas(config),
    serieId: null,
    dispositivoId: d.dispositivoId,
    aviso: null,
  };
}

export interface DatosManual {
  canchaId: string;
  fecha: Fecha;
  inicio: Minutos;
  nombre: string;
  telefono: string;
}

/** RF-25: reserva cargada por el dueño, confirmada de inmediato (D28, D42). */
export function crearReservaManual(
  d: DatosManual,
  ctx: Pick<ContextoSolicitud, 'ahora' | 'config' | 'ocupadas' | 'codigo'>,
): NuevaReserva {
  if (d.nombre.trim().length < 2) throw new ErrorRegla('datos_invalidos', 'Ingrese el nombre del cliente.');
  const franja: Franja = { fecha: d.fecha, inicio: d.inicio, duracionMin: ctx.config.duracionMin };
  validarFranjaDisponible(ctx.config, franja, ctx.ocupadas, ctx.ahora);
  return {
    codigo: ctx.codigo,
    canchaId: d.canchaId,
    ...franja,
    nombre: d.nombre.trim(),
    telefono: normalizarTelefono(d.telefono),
    medio: 'efectivo',
    monto: 'total',
    ultimoMomento: false,
    origen: 'dueno',
    estado: 'confirmada',
    creadaEn: ctx.ahora,
    venceEn: null,
    reglas: congelarReglas(ctx.config),
    serieId: null,
    dispositivoId: null,
    aviso: null,
  };
}

export function montoAPagar(r: Pick<NuevaReserva, 'monto' | 'reglas'>): number {
  return r.monto === 'sena' ? r.reglas.sena : r.reglas.precio;
}
