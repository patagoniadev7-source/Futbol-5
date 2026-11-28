import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migraciones');

export interface EjecutorSql {
  exec(sql: string): Promise<unknown>;
  query<T>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

/** Aplica en orden las migraciones pendientes, cada una en su transacción. */
export async function migrar(sql: EjecutorSql, log: (m: string) => void = () => {}): Promise<void> {
  await sql.exec('CREATE TABLE IF NOT EXISTS _migraciones (nombre text PRIMARY KEY, en timestamptz NOT NULL DEFAULT now())');
  const { rows } = await sql.query<{ nombre: string }>('SELECT nombre FROM _migraciones');
  const aplicadas = new Set(rows.map((r) => r.nombre));
  const archivos = (await readdir(DIR)).filter((f) => f.endsWith('.sql')).sort();
  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) continue;
    const contenido = await readFile(path.join(DIR, archivo), 'utf8');
    await sql.exec(`BEGIN;\n${contenido}\nINSERT INTO _migraciones (nombre) VALUES ('${archivo.replace(/'/g, "''")}');\nCOMMIT;`);
    log(`Aplicada ${archivo}`);
  }
}
