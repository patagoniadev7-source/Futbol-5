import { desc, eq } from 'drizzle-orm';
import { claveTelefono, type TelefonoBloqueado } from '@futbol5/dominio';
import { telefonosBloqueados } from '@/infra/db/esquema';
import type { Db } from '@/infra/db/tipos';

export async function estaBloqueado(db: Db, telefono: string): Promise<boolean> {
  const [b] = await db
    .select({ clave: telefonosBloqueados.clave })
    .from(telefonosBloqueados)
    .where(eq(telefonosBloqueados.clave, claveTelefono(telefono)));
  return !!b;
}

export async function listarBloqueados(db: Db): Promise<TelefonoBloqueado[]> {
  const filas = await db.select().from(telefonosBloqueados).orderBy(desc(telefonosBloqueados.en));
  return filas.map((f) => ({ telefono: f.telefono, motivo: f.motivo, en: f.en.getTime() }));
}
