import { and, asc, eq, gte, inArray, isNotNull, lte, or, sql } from 'drizzle-orm';
import {
  ESTADOS_QUE_OCUPAN,
  estadoEfectivo,
  eventoAutomatico,
  normalizarCodigo,
  normalizarTelefono,
  transicionar,
  type EstadoReserva,
  type Fecha,
  type Franja,
  type NuevaReserva,
  type Reserva,
} from '@futbol5/dominio';
import { eventosReserva, reservas } from '@/infra/db/esquema';
import type { Db } from '@/infra/db/tipos';

type Fila = typeof reservas.$inferSelect;

function aDominio(f: Fila): Reserva {
  return {
    ...f,
    creadaEn: f.creadaEn.getTime(),
    venceEn: f.venceEn ? f.venceEn.getTime() : null,
  };
}

/**
 * Serializa las escrituras de reservas de una cancha dentro de la transacción.
 * La carga es baja (una cancha), así que simplifica el razonamiento sin costo apreciable.
 * La restricción de exclusión de la base sigue siendo la garantía final.
 */
export async function bloquearCancha(db: Db, canchaId: string): Promise<void> {
  await db.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${canchaId}))`);
}

export async function insertar(db: Db, r: NuevaReserva, texto: string): Promise<Reserva> {
  const [fila] = await db
    .insert(reservas)
    .values({ ...r, creadaEn: new Date(r.creadaEn), venceEn: r.venceEn === null ? null : new Date(r.venceEn) })
    .returning();
  if (!fila) throw new Error('No se pudo guardar la reserva.');
  await db.insert(eventosReserva).values({ reservaId: fila.id, en: new Date(r.creadaEn), texto });
  return aDominio(fila);
}

export async function obtener(db: Db, id: string): Promise<Reserva | null> {
  const [f] = await db.select().from(reservas).where(eq(reservas.id, id));
  return f ? aDominio(f) : null;
}

export async function buscarPorCodigo(db: Db, telefono: string, codigo: string): Promise<Reserva | null> {
  const [f] = await db
    .select()
    .from(reservas)
    .where(and(eq(reservas.codigo, normalizarCodigo(codigo)), eq(reservas.telefono, normalizarTelefono(telefono))));
  return f ? aDominio(f) : null;
}

/**
 * Cambia el estado solo si sigue siendo el esperado (control optimista).
 * Devuelve false si otra operación ya lo cambió, lo que vuelve idempotentes a los procesos automáticos.
 */
export async function cambiarEstado(
  db: Db,
  r: Pick<Reserva, 'id' | 'estado'>,
  nuevo: Partial<Pick<Reserva, 'estado' | 'aviso' | 'venceEn'>>,
  en: number,
  texto: string,
): Promise<boolean> {
  const { venceEn, ...resto } = nuevo;
  const filas = await db
    .update(reservas)
    .set({ ...resto, ...(venceEn !== undefined ? { venceEn: venceEn === null ? null : new Date(venceEn) } : {}) })
    .where(and(eq(reservas.id, r.id), eq(reservas.estado, r.estado)))
    .returning({ id: reservas.id });
  if (!filas.length) return false;
  await db.insert(eventosReserva).values({ reservaId: r.id, en: new Date(en), texto });
  return true;
}

const TEXTO_AUTOMATICO = {
  vencer_plazo: 'Liberada: venció el plazo sin confirmación',
  autoconfirmar: 'Confirmada automáticamente al iniciar el turno (último momento)',
  completar: 'Turno jugado',
} as const;

/**
 * Motor de plazos (RF-40..RF-42). Aplica los eventos automáticos vencidos. Idempotente (RNF-10):
 * puede correr desde la tarea programada y antes de cada escritura sin efectos dobles.
 */
export async function consolidarPlazos(db: Db, ahora: number, canchaId?: string): Promise<number> {
  const corte = new Date(ahora);
  const candidatas = await db
    .select()
    .from(reservas)
    .where(
      and(
        canchaId ? eq(reservas.canchaId, canchaId) : undefined,
        or(
          and(eq(reservas.estado, 'pendiente'), isNotNull(reservas.venceEn), lte(reservas.venceEn, corte)),
          and(eq(reservas.estado, 'confirmada'), lte(reservas.fecha, sql`(${corte.toISOString()}::timestamptz AT TIME ZONE 'America/Argentina/Buenos_Aires')::date`)),
        ),
      ),
    );
  let aplicados = 0;
  for (const fila of candidatas) {
    const r = aDominio(fila);
    const evento = eventoAutomatico(r, ahora);
    if (!evento || evento === 'reconfirmar_liberada') continue;
    const estado = transicionar(r.estado, evento as 'vencer_plazo' | 'autoconfirmar' | 'completar');
    const en = evento === 'completar' ? ahora : (r.venceEn ?? ahora);
    if (await cambiarEstado(db, r, { estado, venceEn: null }, en, TEXTO_AUTOMATICO[evento as keyof typeof TEXTO_AUTOMATICO]))
      aplicados++;
  }
  return aplicados;
}

/** Reservas que ocupan horario ese día, según su estado efectivo en este instante. */
export async function delDia(db: Db, canchaId: string, fecha: Fecha, ahora: number): Promise<Reserva[]> {
  const filas = await db
    .select()
    .from(reservas)
    .where(
      and(eq(reservas.canchaId, canchaId), eq(reservas.fecha, fecha), inArray(reservas.estado, [...ESTADOS_QUE_OCUPAN])),
    )
    .orderBy(asc(reservas.inicio));
  return filas
    .map(aDominio)
    .map((r) => ({ ...r, estado: estadoEfectivo(r, ahora) }))
    .filter((r) => ESTADOS_QUE_OCUPAN.includes(r.estado));
}

export const comoFranjas = (rs: readonly Reserva[]): Franja[] =>
  rs.map((r) => ({ fecha: r.fecha, inicio: r.inicio, duracionMin: r.duracionMin }));

export async function pendientesDelDispositivo(db: Db, dispositivoId: string, ahora: number): Promise<number> {
  const filas = await db
    .select()
    .from(reservas)
    .where(and(eq(reservas.dispositivoId, dispositivoId), eq(reservas.estado, 'pendiente')));
  return filas.map(aDominio).filter((r) => estadoEfectivo(r, ahora) === 'pendiente').length;
}

export async function porEstado(db: Db, canchaId: string, estados: EstadoReserva[], desde?: Fecha, hasta?: Fecha) {
  const filas = await db
    .select()
    .from(reservas)
    .where(
      and(
        eq(reservas.canchaId, canchaId),
        inArray(reservas.estado, estados),
        desde ? gte(reservas.fecha, desde) : undefined,
        hasta ? lte(reservas.fecha, hasta) : undefined,
      ),
    )
    .orderBy(asc(reservas.fecha), asc(reservas.inicio));
  return filas.map(aDominio);
}

export async function conAvisoPendiente(db: Db, canchaId: string): Promise<Reserva[]> {
  const filas = await db
    .select()
    .from(reservas)
    .where(and(eq(reservas.canchaId, canchaId), sql`(${reservas.aviso} ->> 'resuelto')::boolean = false`))
    .orderBy(asc(reservas.fecha), asc(reservas.inicio));
  return filas.map(aDominio);
}

export async function guardarAviso(db: Db, id: string, aviso: Reserva['aviso']): Promise<void> {
  await db.update(reservas).set({ aviso }).where(eq(reservas.id, id));
}

export async function historial(db: Db, reservaId: string) {
  return db.select().from(eventosReserva).where(eq(eventosReserva.reservaId, reservaId)).orderBy(asc(eventosReserva.en));
}

export async function deSerie(db: Db, serieId: string): Promise<Reserva[]> {
  const filas = await db.select().from(reservas).where(eq(reservas.serieId, serieId)).orderBy(asc(reservas.fecha));
  return filas.map(aDominio);
}
