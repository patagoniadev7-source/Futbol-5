'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { requerirDueno } from '@/infra/web/cookies';
import { ejecutar, texto, type ResultadoAccion } from '@/infra/web/acciones';
import * as servicio from './servicio';

/** RF-34 */
export async function resolverHoraFijaAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<string>> {
  await requerirDueno();
  const id = texto(f, 'id');
  const resultado = await ejecutar(async () => {
    if (texto(f, 'operacion') === 'aprobar') {
      const r = await servicio.aprobar(deps, id);
      return `Hora fija aprobada: ${r.reservadas} fechas reservadas${r.omitidas ? `, ${r.omitidas} omitidas por estar ocupadas o cerradas` : ''}.`;
    }
    await servicio.rechazar(deps, id);
    return 'Solicitud de hora fija rechazada.';
  });
  revalidatePath('/admin', 'layout');
  // La solicitud desaparece de la lista al resolverse: el resultado se muestra arriba de la página.
  if (resultado.ok) redirect(`/admin/horas-fijas?aviso=${encodeURIComponent(resultado.datos)}`);
  return resultado;
}
