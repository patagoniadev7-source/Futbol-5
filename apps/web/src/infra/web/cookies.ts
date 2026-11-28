import 'server-only';
import { randomUUID } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { validarSesion } from '@/modulos/dueno/servicio';

export const COOKIE_SESION = 'f5_sesion';
const COOKIE_DISPOSITIVO = 'f5_dispositivo';
const UN_ANIO_S = 365 * 24 * 3600;

const base = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/' };

/** Identificador anónimo del dispositivo para el límite de pendientes (D23). Solo en acciones. */
export async function dispositivoId(): Promise<string> {
  const jar = await cookies();
  const actual = jar.get(COOKIE_DISPOSITIVO)?.value;
  if (actual) return actual;
  const nuevo = randomUUID();
  jar.set(COOKIE_DISPOSITIVO, nuevo, { ...base, maxAge: UN_ANIO_S });
  return nuevo;
}

export async function dispositivoIdActual(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_DISPOSITIVO)?.value;
}

export async function guardarSesion(token: string, expiraEn: number): Promise<void> {
  (await cookies()).set(COOKIE_SESION, token, { ...base, sameSite: 'strict', expires: new Date(expiraEn) });
}

export async function tokenSesion(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_SESION)?.value;
}

export async function borrarSesion(): Promise<void> {
  (await cookies()).delete(COOKIE_SESION);
}

/** Protege páginas y acciones del panel. Toda acción del dueño debe llamarla, no solo el layout. */
export async function requerirDueno(): Promise<string> {
  const id = await validarSesion(deps, await tokenSesion());
  if (!id) redirect('/admin/ingresar');
  return id;
}

export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'desconocida';
}
