import { asc, eq } from 'drizzle-orm';
import type { Configuracion, DatosBancarios } from '@futbol5/dominio';
import { canchas, datosBancarios } from '@/infra/db/esquema';
import type { Db } from '@/infra/db/tipos';

export interface Cancha {
  id: string;
  nombre: string;
  telefonoDueno: string;
  config: Configuracion;
}

/** RF-51: la interfaz opera con una sola cancha; el modelo admite varias (RF-50). */
export async function canchaPrincipal(db: Db): Promise<Cancha | null> {
  const [c] = await db.select().from(canchas).orderBy(asc(canchas.creadaEn)).limit(1);
  return c ?? null;
}

export async function actualizarCancha(
  db: Db,
  id: string,
  cambios: Partial<Pick<Cancha, 'nombre' | 'telefonoDueno' | 'config'>>,
): Promise<void> {
  await db.update(canchas).set(cambios).where(eq(canchas.id, id));
}

export async function crearCancha(db: Db, c: Omit<Cancha, 'id'>): Promise<string> {
  const [fila] = await db.insert(canchas).values(c).returning({ id: canchas.id });
  if (!fila) throw new Error('No se pudo crear la cancha.');
  return fila.id;
}

export async function obtenerDatosBancarios(db: Db, canchaId: string): Promise<(DatosBancarios & { actualizadoEn: Date }) | null> {
  const [d] = await db.select().from(datosBancarios).where(eq(datosBancarios.canchaId, canchaId));
  return d ?? null;
}

export async function guardarDatosBancarios(db: Db, canchaId: string, d: DatosBancarios, en: number): Promise<void> {
  const valores = { ...d, actualizadoEn: new Date(en) };
  await db
    .insert(datosBancarios)
    .values({ canchaId, ...valores })
    .onConflictDoUpdate({ target: datosBancarios.canchaId, set: valores });
}
