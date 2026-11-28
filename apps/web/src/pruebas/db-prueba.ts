import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { configuracionPorDefecto, type Configuracion } from '@futbol5/dominio';
import { drizzle } from 'drizzle-orm/pglite';
import { esquema } from '@/infra/db/esquema';
import { migrar } from '@/infra/db/migraciones';
import type { Deps } from '@/infra/db/tipos';
import { crearCancha } from '@/modulos/canchas/repositorio';

/** Base PostgreSQL real en memoria (PGlite) con las migraciones aplicadas y una cancha. */
export async function crearEntorno(ahoraInicial: number, config: Partial<Configuracion> = {}) {
  const pg = new PGlite({ extensions: { btree_gist } });
  await migrar(pg);
  const db = drizzle(pg, { schema: esquema }) as unknown as Deps['db'];
  const canchaId = await crearCancha(db, {
    nombre: 'Cancha de prueba',
    telefonoDueno: '5492804000000',
    config: { ...configuracionPorDefecto(), precio: 40000, sena: 10000, ...config },
  });
  let ahora = ahoraInicial;
  let semilla = 1;
  const deps: Deps = {
    db,
    ahora: () => ahora,
    // Generador determinista para que las pruebas sean repetibles.
    azar: () => ((semilla = (semilla * 16807) % 2147483647) - 1) / 2147483646,
  };
  return { deps, pg, canchaId, avanzar: (ms: number) => (ahora += ms), fijar: (ms: number) => (ahora = ms) };
}
