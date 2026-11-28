import { and, eq, gt, gte, lt, sql } from 'drizzle-orm';
import { ErrorRegla } from '@futbol5/dominio';
import { duenos, intentosIngreso, sesiones } from '@/infra/db/esquema';
import type { Deps } from '@/infra/db/tipos';
import { HASH_SENUELO, MIN_LARGO_CONTRASENA, hashContrasena, verificarContrasena } from '@/infra/seguridad/contrasena';
import { hashToken, tokenAleatorio } from '@/infra/seguridad/tokens';
import { registrar } from '@/modulos/auditoria/repositorio';

export const DURACION_SESION_MS = 7 * 24 * 3_600_000;
const VENTANA_INTENTOS_MS = 15 * 60_000;
const MAX_FALLOS_POR_USUARIO = 5;
const MAX_FALLOS_POR_IP = 20;

export interface Sesion {
  token: string;
  expiraEn: number;
}

async function fallosRecientes(deps: Deps, clave: string, ahora: number): Promise<number> {
  const [fila] = await deps.db
    .select({ n: sql<number>`count(*)::int` })
    .from(intentosIngreso)
    .where(and(eq(intentosIngreso.clave, clave), gte(intentosIngreso.en, new Date(ahora - VENTANA_INTENTOS_MS))));
  return fila?.n ?? 0;
}

/**
 * RF-20, RNF-04: ingreso del dueño con límite de intentos fallidos por usuario y por IP.
 * El mensaje de error es el mismo para usuario inexistente y contraseña incorrecta.
 */
export async function ingresar(deps: Deps, usuario: string, contrasena: string, ip: string): Promise<Sesion> {
  const ahora = deps.ahora();
  const claveUsuario = `u:${usuario.trim().toLowerCase()}`;
  const claveIp = `ip:${ip}`;
  const [fu, fi] = await Promise.all([fallosRecientes(deps, claveUsuario, ahora), fallosRecientes(deps, claveIp, ahora)]);
  if (fu >= MAX_FALLOS_POR_USUARIO || fi >= MAX_FALLOS_POR_IP)
    throw new ErrorRegla('datos_invalidos', 'Demasiados intentos fallidos. Espere 15 minutos e intente de nuevo.');

  const [dueno] = await deps.db.select().from(duenos).where(eq(duenos.usuario, usuario.trim().toLowerCase()));
  const ok = await verificarContrasena(contrasena, dueno?.hashContrasena ?? HASH_SENUELO);
  if (!dueno || !ok) {
    await deps.db.insert(intentosIngreso).values([
      { clave: claveUsuario, en: new Date(ahora) },
      { clave: claveIp, en: new Date(ahora) },
    ]);
    throw new ErrorRegla('datos_invalidos', 'Usuario o contraseña incorrectos.');
  }

  const token = tokenAleatorio();
  const expiraEn = ahora + DURACION_SESION_MS;
  await deps.db.transaction(async (tx) => {
    await tx.delete(sesiones).where(lt(sesiones.expiraEn, new Date(ahora)));
    await tx.delete(intentosIngreso).where(eq(intentosIngreso.clave, claveUsuario));
    await tx.insert(sesiones).values({ hashToken: hashToken(token), duenoId: dueno.id, creadaEn: new Date(ahora), expiraEn: new Date(expiraEn) });
    await registrar(tx, ahora, 'Ingresó al panel');
  });
  return { token, expiraEn };
}

/** Devuelve el id del dueño si el token corresponde a una sesión vigente. */
export async function validarSesion(deps: Deps, token: string | undefined): Promise<string | null> {
  if (!token) return null;
  const [s] = await deps.db
    .select({ duenoId: sesiones.duenoId })
    .from(sesiones)
    .where(and(eq(sesiones.hashToken, hashToken(token)), gt(sesiones.expiraEn, new Date(deps.ahora()))));
  return s?.duenoId ?? null;
}

export async function cerrarSesion(deps: Deps, token: string): Promise<void> {
  await deps.db.delete(sesiones).where(eq(sesiones.hashToken, hashToken(token)));
}

/** D48: reautenticación para acciones sensibles. */
export async function verificarContrasenaDueno(deps: Deps, duenoId: string, contrasena: string): Promise<boolean> {
  const [d] = await deps.db.select().from(duenos).where(eq(duenos.id, duenoId));
  return !!d && (await verificarContrasena(contrasena, d.hashContrasena));
}

/**
 * Crea el dueño o reemplaza su contraseña. Lo usa el script de configuración inicial, que es también
 * el método de recuperación de cuenta por ahora (RF-21): requiere acceso al servidor.
 * Cierra todas las sesiones abiertas.
 */
export async function establecerDueno(deps: Deps, usuario: string, contrasena: string): Promise<void> {
  if (contrasena.length < MIN_LARGO_CONTRASENA)
    throw new ErrorRegla('datos_invalidos', `La contraseña debe tener al menos ${MIN_LARGO_CONTRASENA} caracteres.`);
  const hash = await hashContrasena(contrasena);
  const u = usuario.trim().toLowerCase();
  await deps.db.transaction(async (tx) => {
    await tx.delete(sesiones);
    await tx
      .insert(duenos)
      .values({ usuario: u, hashContrasena: hash })
      .onConflictDoUpdate({ target: duenos.unico, set: { usuario: u, hashContrasena: hash } });
    await registrar(tx, deps.ahora(), 'Se estableció la contraseña del dueño', true);
  });
}
