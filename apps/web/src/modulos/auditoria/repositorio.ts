import { desc } from 'drizzle-orm';
import { auditoria } from '@/infra/db/esquema';
import type { Db } from '@/infra/db/tipos';

/** RNF-06: registra una acción del dueño. `sensible` la destaca en el panel (D48). */
export async function registrar(db: Db, en: number, accion: string, sensible = false): Promise<void> {
  await db.insert(auditoria).values({ en: new Date(en), accion, sensible });
}

export async function ultimas(db: Db, limite = 100) {
  return db.select().from(auditoria).orderBy(desc(auditoria.en)).limit(limite);
}
