// Uso: DATABASE_URL=... npm run db:migrar
import { Client } from 'pg';
import { migrar } from './migraciones';
import { urlDesdeEntorno } from './url-desde-entorno';

const client = new Client({ connectionString: urlDesdeEntorno() });
await client.connect();
try {
  await migrar(
    { exec: (sql) => client.query(sql), query: async (sql, params) => client.query(sql, params) as never },
    console.log,
  );
  console.log('Migraciones al día.');
} finally {
  await client.end();
}
