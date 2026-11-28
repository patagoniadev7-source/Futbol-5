import { and, asc, desc, eq, inArray, ne } from 'drizzle-orm';
import { normalizarCodigo, normalizarTelefono, type NuevaSerie, type Serie } from '@futbol5/dominio';
import { seriesHoraFija, type FechaOmitida } from '@/infra/db/esquema';
import type { Db } from '@/infra/db/tipos';

type Fila = typeof seriesHoraFija.$inferSelect;
export type SerieGuardada = Serie & { omitidas: FechaOmitida[]; creadaEn: number };

const aDominio = (f: Fila): SerieGuardada => ({ ...f, creadaEn: f.creadaEn.getTime() });

export async function insertar(db: Db, s: NuevaSerie): Promise<SerieGuardada> {
  const [fila] = await db
    .insert(seriesHoraFija)
    .values({ ...s, omitidas: [], creadaEn: new Date(s.creadaEn) })
    .returning();
  if (!fila) throw new Error('No se pudo guardar la serie.');
  return aDominio(fila);
}

export async function obtener(db: Db, id: string): Promise<SerieGuardada | null> {
  const [f] = await db.select().from(seriesHoraFija).where(eq(seriesHoraFija.id, id));
  return f ? aDominio(f) : null;
}

export async function buscarPorCodigo(db: Db, telefono: string, codigo: string): Promise<SerieGuardada | null> {
  const [f] = await db
    .select()
    .from(seriesHoraFija)
    .where(and(eq(seriesHoraFija.codigo, normalizarCodigo(codigo)), eq(seriesHoraFija.telefono, normalizarTelefono(telefono))));
  return f ? aDominio(f) : null;
}

/** Cambia el estado solo si sigue siendo el esperado (control optimista). */
export async function resolver(
  db: Db,
  id: string,
  estado: 'aprobada' | 'rechazada',
  omitidas: FechaOmitida[] = [],
): Promise<boolean> {
  const filas = await db
    .update(seriesHoraFija)
    .set({ estado, omitidas })
    .where(and(eq(seriesHoraFija.id, id), eq(seriesHoraFija.estado, 'solicitada')))
    .returning({ id: seriesHoraFija.id });
  return filas.length > 0;
}

export async function renovacionVigente(db: Db, serieAnteriorId: string): Promise<boolean> {
  const [f] = await db
    .select({ id: seriesHoraFija.id })
    .from(seriesHoraFija)
    .where(and(eq(seriesHoraFija.serieAnteriorId, serieAnteriorId), ne(seriesHoraFija.estado, 'rechazada')));
  return !!f;
}

export async function porEstado(db: Db, canchaId: string, estados: SerieGuardada['estado'][]): Promise<SerieGuardada[]> {
  const filas = await db
    .select()
    .from(seriesHoraFija)
    .where(and(eq(seriesHoraFija.canchaId, canchaId), inArray(seriesHoraFija.estado, estados)))
    .orderBy(asc(seriesHoraFija.diaSemana), asc(seriesHoraFija.inicio), desc(seriesHoraFija.creadaEn));
  return filas.map(aDominio);
}
