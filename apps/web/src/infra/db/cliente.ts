import 'server-only';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { esquema } from './esquema';

const globalParaDb = globalThis as unknown as { pool?: Pool };

function crearPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta la variable de entorno DATABASE_URL.');
  return new Pool({ connectionString: url, max: 5 });
}

// En desarrollo, Next recarga módulos: se reutiliza el pool para no agotar conexiones.
const pool = globalParaDb.pool ?? crearPool();
if (process.env.NODE_ENV !== 'production') globalParaDb.pool = pool;

export const db = drizzle(pool, { schema: esquema });
