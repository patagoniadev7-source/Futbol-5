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

export async function bloquear(db: Db, b: TelefonoBloqueado): Promise<void> {
  await db.insert(telefonosBloqueados).values({ clave: claveTelefono(b.telefono), telefono: b.telefono, motivo: b.motivo, en: new Date(b.en) });
}

export async function desbloquear(db: Db, telefono: string): Promise<boolean> {
  const filas = await db
    .delete(telefonosBloqueados)
    .where(eq(telefonosBloqueados.clave, claveTelefono(telefono)))
    .returning({ clave: telefonosBloqueados.clave });
  return filas.length > 0;
}
