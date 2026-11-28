import type { ExtractTablesWithRelations } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT, PgTransaction } from 'drizzle-orm/pg-core';
import type { esquema } from './esquema';

type Esquema = typeof esquema;

/** Base de datos o transacción. Los repositorios aceptan cualquiera de las dos. */
export type Db =
  | PgDatabase<PgQueryResultHKT, Esquema>
  | PgTransaction<PgQueryResultHKT, Esquema, ExtractTablesWithRelations<Esquema>>;

/** Dependencias que reciben los casos de uso. Se inyectan para poder probarlos. */
export interface Deps {
  db: PgDatabase<PgQueryResultHKT, Esquema>;
  ahora: () => number;
  azar: () => number;
}
