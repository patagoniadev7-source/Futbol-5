import {
  ErrorRegla,
  cancelacionATiempo,
  cancelarPorCliente as reglaCancelarCliente,
  cancelarPorDueno as reglaCancelarDueno,
  crearReservaManual,
  crearSolicitud,
  fechaCorta,
  franjasDelDia,
  generarCodigo,
  hhmm,
  inicioMs,
  transicionar,
  type DatosManual,
  type DatosSolicitud,
  type Fecha,
  type Minutos,
  type NuevaReserva,
  type Reserva,
} from '@futbol5/dominio';
import { VIOLACION_EXCLUSION, VIOLACION_UNICIDAD, codigoPostgres } from '@/infra/db/errores';
import type { Db, Deps } from '@/infra/db/tipos';
import { registrar } from '@/modulos/auditoria/repositorio';
import { canchaPrincipal, type Cancha } from '@/modulos/canchas/repositorio';
import { estaBloqueado } from '@/modulos/clientes/repositorio';
import * as repo from './repositorio';

export type EstadoTurno = 'libre' | 'pendiente' | 'ocupado' | 'pasado';

export interface Turno {
  fecha: Fecha;
  inicio: Minutos;
  duracionMin: number;
  estado: EstadoTurno;
  reserva?: Reserva;
}

export async function canchaActual(db: Db): Promise<Cancha> {
  const c = await canchaPrincipal(db);
  if (!c) throw new Error('La cancha no está configurada. Ejecute la configuración inicial.');
  return c;
}

/** RF-01, RF-32: grilla del día con su ocupación, calculada con el estado efectivo actual. */
export async function turnosDelDia(deps: Deps, fecha: Fecha): Promise<{ cancha: Cancha; turnos: Turno[] }> {
  const ahora = deps.ahora();
  const c = await canchaActual(deps.db);
  const ocupan = await repo.delDia(deps.db, c.id, fecha, ahora);
  const turnos = franjasDelDia(c.config, fecha).map((f): Turno => {
    const r = ocupan.find((o) => o.inicio < f.inicio + f.duracionMin && f.inicio < o.inicio + o.duracionMin);
    if (r) return { ...f, estado: r.estado === 'pendiente' ? 'pendiente' : 'ocupado', reserva: r };
    return { ...f, estado: inicioMs(f) <= ahora ? 'pasado' : 'libre' };
  });
  return { cancha: c, turnos };
}

/**
 * Inserta con reintento ante colisión de código, y traduce la violación de la restricción
 * de exclusión en un mensaje para el usuario (RNF-01).
 */
export async function insertarSegura(
  tx: Db,
  armar: (codigo: string) => NuevaReserva,
  azar: () => number,
  texto: (r: NuevaReserva) => string,
) {
  for (let intento = 0; intento < 5; intento++) {
    const nueva = armar(generarCodigo(azar)); // las violaciones de reglas se lanzan acá, sin reintentar
    try {
      return await tx.transaction((sp) => repo.insertar(sp, nueva, texto(nueva)));
    } catch (e) {
      const codigo = codigoPostgres(e);
      if (codigo === VIOLACION_EXCLUSION)
        throw new ErrorRegla('turno_ocupado', 'Ese turno ya no está disponible. Elija otro horario.');
      if (codigo !== VIOLACION_UNICIDAD) throw e;
    }
  }
  throw new Error('No se pudo generar un código de reserva único.');
}

/** RF-03..RF-09, RF-46: solicitud del cliente invitado. */
export async function solicitarTurno(deps: Deps, d: Omit<DatosSolicitud, 'canchaId'>): Promise<Reserva> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const c = await canchaActual(tx);
    await repo.bloquearCancha(tx, c.id);
    await repo.consolidarPlazos(tx, ahora, c.id);
    // Secuencial: una transacción usa una sola conexión y no admite consultas en paralelo.
    const ocupadas = await repo.delDia(tx, c.id, d.fecha, ahora);
    const pendientes = await repo.pendientesDelDispositivo(tx, d.dispositivoId, ahora);
    const bloqueado = await estaBloqueado(tx, d.telefono);
    const datos = { ...d, canchaId: c.id };
    const contexto = { ahora, config: c.config, ocupadas: repo.comoFranjas(ocupadas), pendientesDelDispositivo: pendientes, telefonoBloqueado: bloqueado };
    return insertarSegura(
      tx,
      (codigo) => crearSolicitud(datos, { ...contexto, codigo }),
      deps.azar,
      (r) => (r.ultimoMomento ? 'Solicitud de último momento' : 'Solicitud enviada'),
    );
  });
}

/** RF-25: reserva manual del dueño, confirmada de inmediato. */
export async function crearManual(deps: Deps, d: Omit<DatosManual, 'canchaId'>): Promise<Reserva> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const c = await canchaActual(tx);
    await repo.bloquearCancha(tx, c.id);
    await repo.consolidarPlazos(tx, ahora, c.id);
    const ocupadas = repo.comoFranjas(await repo.delDia(tx, c.id, d.fecha, ahora));
    const datos = { ...d, canchaId: c.id };
    const r = await insertarSegura(
      tx,
      (codigo) => crearReservaManual(datos, { ahora, config: c.config, ocupadas, codigo }),
      deps.azar,
      () => 'Cargada por el dueño',
    );
    await registrar(tx, ahora, `Cargó una reserva manual para ${r.nombre} (${fechaCorta(r.fecha)} ${hhmm(r.inicio)})`);
    return r;
  });
}

async function obtenerOFallar(db: Db, id: string): Promise<Reserva> {
  const r = await repo.obtener(db, id);
  if (!r) throw new ErrorRegla('datos_invalidos', 'Reserva no encontrada.');
  return r;
}

const descripcion = (r: Reserva) => `${r.codigo} (${r.nombre}, ${fechaCorta(r.fecha)} ${hhmm(r.inicio)})`;

/** Ejecuta una acción del dueño sobre una reserva con los plazos ya consolidados. */
async function accionDueno(deps: Deps, id: string, aplicar: (tx: Db, r: Reserva, ahora: number) => Promise<void>) {
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    const previa = await obtenerOFallar(tx, id);
    await repo.bloquearCancha(tx, previa.canchaId);
    await repo.consolidarPlazos(tx, ahora, previa.canchaId);
    const r = await obtenerOFallar(tx, id);
    await aplicar(tx, r, ahora);
  });
}

function asegurar(ok: boolean): void {
  if (!ok) throw new ErrorRegla('transicion_invalida', 'La reserva cambió mientras tanto. Actualice la página.');
}

/** RF-24 */
export async function confirmar(deps: Deps, id: string): Promise<void> {
  await accionDueno(deps, id, async (tx, r, ahora) => {
    const estado = transicionar(r.estado, 'confirmar');
    asegurar(await repo.cambiarEstado(tx, r, { estado, venceEn: null }, ahora, 'Confirmada por el dueño'));
    await registrar(tx, ahora, `Confirmó la reserva ${descripcion(r)}`);
  });
}

/** RF-24 */
export async function rechazar(deps: Deps, id: string): Promise<void> {
  await accionDueno(deps, id, async (tx, r, ahora) => {
    const estado = transicionar(r.estado, 'rechazar');
    asegurar(await repo.cambiarEstado(tx, r, { estado, venceEn: null }, ahora, 'Rechazada por el dueño'));
    await registrar(tx, ahora, `Rechazó la reserva ${descripcion(r)}`);
  });
}

/** RF-24, D12 */
export async function darDeBaja(deps: Deps, id: string): Promise<void> {
  await accionDueno(deps, id, async (tx, r, ahora) => {
    const { estado, aviso } = reglaCancelarDueno(r);
    asegurar(await repo.cambiarEstado(tx, r, { estado, aviso, venceEn: null }, ahora, 'Dada de baja por el dueño'));
    await registrar(tx, ahora, `Dio de baja la reserva ${descripcion(r)}`);
  });
}

/** RF-30 */
export async function resolverAviso(deps: Deps, id: string): Promise<void> {
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    const r = await obtenerOFallar(tx, id);
    if (!r.aviso || r.aviso.resuelto) return;
    await repo.guardarAviso(tx, id, { ...r.aviso, resuelto: true });
    await registrar(tx, ahora, `Marcó como resuelto el aviso de ${descripcion(r)}`);
  });
}

export interface ConsultaCancelacion {
  reserva: Reserva;
  aTiempo: boolean;
  cancelable: boolean;
}

/** RF-10, RF-11: el cliente consulta antes de cancelar, para ver si pierde la seña. */
export async function consultarParaCancelar(deps: Deps, telefono: string, codigo: string): Promise<ConsultaCancelacion> {
  const ahora = deps.ahora();
  await repo.consolidarPlazos(deps.db, ahora);
  const r = await repo.buscarPorCodigo(deps.db, telefono, codigo);
  if (!r) throw new ErrorRegla('datos_invalidos', 'No encontramos una reserva con ese teléfono y código.');
  const cancelable = (r.estado === 'pendiente' || r.estado === 'confirmada') && inicioMs(r) > ahora;
  return { reserva: r, aTiempo: cancelacionATiempo(r, ahora), cancelable };
}

export async function cancelarPorCliente(deps: Deps, telefono: string, codigo: string): Promise<{ aTiempo: boolean }> {
  const previa = await repo.buscarPorCodigo(deps.db, telefono, codigo);
  if (!previa) throw new ErrorRegla('datos_invalidos', 'No encontramos una reserva con ese teléfono y código.');
  return cancelarReservaDeCliente(deps, previa.id);
}

/**
 * Cancela una reserva en nombre del cliente. Quien llama debe haber verificado su identidad
 * (teléfono + código de la reserva o de su serie de hora fija). RF-10, RF-14, D35.
 */
export async function cancelarReservaDeCliente(deps: Deps, id: string): Promise<{ aTiempo: boolean }> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const previa = await obtenerOFallar(tx, id);
    await repo.bloquearCancha(tx, previa.canchaId);
    await repo.consolidarPlazos(tx, ahora, previa.canchaId);
    const r = await obtenerOFallar(tx, id);
    const res = reglaCancelarCliente(r, ahora);
    const texto = res.aTiempo ? 'Cancelada por el cliente a tiempo' : 'Cancelada por el cliente fuera de término';
    asegurar(await repo.cambiarEstado(tx, r, { estado: res.estado, aviso: res.aviso, venceEn: null }, ahora, texto));
    return { aTiempo: res.aTiempo };
  });
}

/** Resumen para el panel del dueño (RF-22, RF-30). */
export async function resumenPanel(deps: Deps, desde: Fecha, hasta: Fecha) {
  const ahora = deps.ahora();
  await repo.consolidarPlazos(deps.db, ahora);
  const c = await canchaActual(deps.db);
  const [pendientes, proximas, avisos] = await Promise.all([
    repo.porEstado(deps.db, c.id, ['pendiente']),
    repo.porEstado(deps.db, c.id, ['confirmada'], desde, hasta),
    repo.conAvisoPendiente(deps.db, c.id),
  ]);
  return { cancha: c, pendientes, proximas, avisos };
}

export { consolidarPlazos } from './repositorio';
