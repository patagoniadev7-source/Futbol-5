// Configuración inicial y recuperación de cuenta (RF-21).
// Uso: DATABASE_URL=... npm run db:dueno -- <usuario>   (la contraseña se pide por consola)
import { createInterface } from 'node:readline/promises';
import { configuracionPorDefecto } from '@futbol5/dominio';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { azarSeguro } from '../seguridad/tokens';
import { establecerDueno } from '../../modulos/dueno/servicio';
import { canchaPrincipal, crearCancha } from '../../modulos/canchas/repositorio';
import { esquema } from './esquema';
import type { Deps } from './tipos';
import { urlDesdeEntorno } from './url-desde-entorno';

const usuario = process.argv[2];
if (!usuario) {
  console.error('Indique el usuario: npm run db:dueno -- <usuario>');
  process.exit(1);
}
const rl = createInterface({ input: process.stdin, output: process.stdout });
const contrasena = await rl.question('Nueva contraseña (mínimo 10 caracteres): ');
rl.close();

const pool = new Pool({ connectionString: urlDesdeEntorno() });
const deps: Deps = { db: drizzle(pool, { schema: esquema }), ahora: () => Date.now(), azar: azarSeguro };
try {
  if (!(await canchaPrincipal(deps.db))) {
    await crearCancha(deps.db, { nombre: 'Mi cancha', telefonoDueno: '', config: configuracionPorDefecto() });
    console.log('Cancha creada con la configuración por defecto. Complete precio, seña y datos en el panel.');
  }
  await establecerDueno(deps, usuario, contrasena);
  console.log(`Listo. El dueño "${usuario.toLowerCase()}" puede ingresar en /admin. Se cerraron las sesiones abiertas.`);
} finally {
  await pool.end();
}
