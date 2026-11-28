'use server';
import { revalidatePath } from 'next/cache';
import { deps } from '@/infra/contexto';
import { requerirDueno } from '@/infra/web/cookies';
import { ejecutar, texto, type ResultadoAccion } from '@/infra/web/acciones';
import * as servicio from './servicio';

/** RF-36 */
export async function bloquearAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  await requerirDueno();
  const resultado = await ejecutar(
    () => servicio.bloquear(deps, texto(f, 'telefono'), texto(f, 'motivo').slice(0, 200)),
    'Teléfono bloqueado. Revise abajo si tiene reservas activas.',
  );
  revalidatePath('/admin', 'layout');
  return resultado;
}

export async function desbloquearAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  await requerirDueno();
  const resultado = await ejecutar(() => servicio.desbloquear(deps, texto(f, 'telefono')), 'Teléfono desbloqueado.');
  revalidatePath('/admin', 'layout');
  return resultado;
}
