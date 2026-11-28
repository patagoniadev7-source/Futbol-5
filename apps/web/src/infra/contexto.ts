import 'server-only';
import { db } from './db/cliente';
import type { Deps } from './db/tipos';
import { azarSeguro } from './seguridad/tokens';

/** Dependencias reales de la aplicación. Las pruebas construyen las suyas (ver pruebas/db-prueba.ts). */
export const deps: Deps = { db, ahora: () => Date.now(), azar: azarSeguro };
