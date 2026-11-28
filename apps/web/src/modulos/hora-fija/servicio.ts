import {
  ErrorRegla,
  cancelacionATiempo,
  crearRenovacion,
  crearSolicitudSerie,
  generarCodigo,
  hhmm,
  inicioMs,
  nombreDia,
  planificarSerie,
  puedeRenovar,
  reservaDeSerie,
  type DatosSerie,
  type Reserva,
} from '@futbol5/dominio';
import { VIOLACION_UNICIDAD, codigoPostgres } from '@/infra/db/errores';
import type { Db, Deps } from '@/infra/db/tipos';
import { registrar } from '@/modulos/auditoria/repositorio';
import { estaBloqueado } from '@/modulos/clientes/repositorio';
import * as reservas from '@/modulos/reservas/repositorio';
import { canchaActual, cancelarReservaDeCliente, insertarSegura } from '@/modulos/reservas/servicio';
import * as repo from './repositorio';
import type { SerieGuardada } from './repositorio';

const describir = (s: Pick<SerieGuardada, 'nombre' | 'diaSemana' | 'inicio'>) =>
  `${s.nombre} (${nombreDia(s.diaSemana)} ${hhmm(s.inicio)})`;

async function insertarSerie(tx: Db, armar: (codigo: string) => Parameters<typeof repo.insertar>[1], azar: () => number) {
  for (let intento = 0; intento < 5; intento++) {
    const nueva = armar(generarCodigo(azar));
    try {
      return await tx.transaction((sp) => repo.insertar(sp, nueva));
    } catch (e) {
      if (codigoPostgres(e) !== VIOLACION_UNICIDAD) throw e;
    }
  }
  throw new Error('No se pudo generar un código único.');
}

/** RF-12 */
export async function solicitar(deps: Deps, d: Omit<DatosSerie, 'canchaId'>): Promise<SerieGuardada> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const c = await canchaActual(tx);
    const telefonoBloqueado = await estaBloqueado(tx, d.telefono);
    return insertarSerie(
      tx,
      (codigo) => crearSolicitudSerie({ ...d, canchaId: c.id }, { ahora, config: c.config, telefonoBloqueado, codigo }),
      deps.azar,
    );
  });
}

async function serieDelCliente(db: Db, telefono: string, codigo: string): Promise<SerieGuardada> {
  const s = await repo.buscarPorCodigo(db, telefono, codigo);
  if (!s) throw new ErrorRegla('datos_invalidos', 'No encontramos una hora fija con ese teléfono y código.');
  return s;
}

/** RF-13 */
export async function renovar(deps: Deps, telefono: string, codigo: string): Promise<SerieGuardada> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const anterior = await serieDelCliente(tx, telefono, codigo);
    if (await repo.renovacionVigente(tx, anterior.id))
      throw new ErrorRegla('datos_invalidos', 'Ya pidió la renovación de esta hora fija.');
    const c = await canchaActual(tx);
    const telefonoBloqueado = await estaBloqueado(tx, anterior.telefono);
    return insertarSerie(tx, (cod) => crearRenovacion(anterior, { ahora, config: c.config, telefonoBloqueado, codigo: cod }), deps.azar);
  });
}

/**
 * RF-34, RF-45: el dueño aprueba. Cada fecha libre pasa a ser una reserva pendiente de su seña
 * semanal (D44); las ocupadas por reservas previas y las cerradas se omiten (D37, D38).
 */
export async function aprobar(deps: Deps, id: string): Promise<{ reservadas: number; omitidas: number }> {
  const ahora = deps.ahora();
  return deps.db.transaction(async (tx) => {
    const c = await canchaActual(tx);
    await reservas.bloquearCancha(tx, c.id);
    await reservas.consolidarPlazos(tx, ahora, c.id);
    const s = await repo.obtener(tx, id);
    if (!s || s.estado !== 'solicitada') throw new ErrorRegla('transicion_invalida', 'La solicitud de hora fija ya no está pendiente.');
    const ocupadas: Reserva[] = [];
    for (const f of s.fechas) ocupadas.push(...(await reservas.delDia(tx, c.id, f, ahora)));
    const plan = planificarSerie(c.config, s, reservas.comoFranjas(ocupadas), ahora);
    for (const fecha of plan.reservables) {
      await insertarSegura(
        tx,
        (codigo) => reservaDeSerie(s, fecha, { ahora, config: c.config, codigo }),
        deps.azar,
        () => 'Fecha de hora fija aprobada; falta confirmar la seña semanal',
      );
    }
    if (!(await repo.resolver(tx, id, 'aprobada', plan.omitidas)))
      throw new ErrorRegla('transicion_invalida', 'La solicitud cambió mientras tanto. Actualice la página.');
    await registrar(tx, ahora, `Aprobó la hora fija de ${describir(s)}: ${plan.reservables.length} fechas, ${plan.omitidas.length} omitidas`);
    return { reservadas: plan.reservables.length, omitidas: plan.omitidas.length };
  });
}

export async function rechazar(deps: Deps, id: string): Promise<void> {
  const ahora = deps.ahora();
  await deps.db.transaction(async (tx) => {
    const s = await repo.obtener(tx, id);
    if (!s || !(await repo.resolver(tx, id, 'rechazada')))
      throw new ErrorRegla('transicion_invalida', 'La solicitud de hora fija ya no está pendiente.');
    await registrar(tx, ahora, `Rechazó la hora fija de ${describir(s)}`);
  });
}

export interface SerieConFechas {
  serie: SerieGuardada;
  reservas: Reserva[];
}

/** RF-33: series vigentes y solicitudes, para el panel del dueño. */
export async function paraPanel(deps: Deps): Promise<{ solicitadas: SerieGuardada[]; vigentes: SerieConFechas[] }> {
  const ahora = deps.ahora();
  await reservas.consolidarPlazos(deps.db, ahora);
  const c = await canchaActual(deps.db);
  const [solicitadas, aprobadas] = await Promise.all([
    repo.porEstado(deps.db, c.id, ['solicitada']),
    repo.porEstado(deps.db, c.id, ['aprobada']),
  ]);
  const vigentes = await Promise.all(
    aprobadas.map(async (serie) => ({ serie, reservas: await reservas.deSerie(deps.db, serie.id) })),
  );
  return {
    solicitadas,
    vigentes: vigentes.filter((v) => v.serie.fechas.some((f) => inicioMs({ fecha: f, inicio: v.serie.inicio }) > ahora)),
  };
}

export interface ConsultaSerie {
  serie: SerieGuardada;
  fechas: { reserva: Reserva; cancelable: boolean; aTiempo: boolean }[];
  puedeRenovar: boolean;
  renovacionPedida: boolean;
}

/** Vista del cliente con teléfono + código de la serie (RF-13, RF-14). */
export async function consultar(deps: Deps, telefono: string, codigo: string): Promise<ConsultaSerie> {
  const ahora = deps.ahora();
  await reservas.consolidarPlazos(deps.db, ahora);
  const serie = await serieDelCliente(deps.db, telefono, codigo);
  const [rs, renovacionPedida] = await Promise.all([reservas.deSerie(deps.db, serie.id), repo.renovacionVigente(deps.db, serie.id)]);
  return {
    serie,
    fechas: rs.map((r) => ({
      reserva: r,
      cancelable: (r.estado === 'pendiente' || r.estado === 'confirmada') && inicioMs(r) > ahora,
      aTiempo: cancelacionATiempo(r, ahora),
    })),
    puedeRenovar: puedeRenovar(serie, ahora) && !renovacionPedida,
    renovacionPedida,
  };
}

/** RF-14, D35: cancela una fecha; la serie continúa. */
export async function cancelarFecha(deps: Deps, telefono: string, codigo: string, reservaId: string) {
  const serie = await serieDelCliente(deps.db, telefono, codigo);
  const r = await reservas.obtener(deps.db, reservaId);
  if (!r || r.serieId !== serie.id) throw new ErrorRegla('datos_invalidos', 'Esa fecha no pertenece a su hora fija.');
  return cancelarReservaDeCliente(deps, r.id);
}
