'use server';
import { esFechaValida } from '@futbol5/dominio';
import { revalidatePath } from 'next/cache';
import { deps } from '@/infra/contexto';
import { requerirDueno } from '@/infra/web/cookies';
import { ejecutar, entero, texto, type ResultadoAccion } from '@/infra/web/acciones';
import * as servicio from './servicio';

type Operacion = 'confirmar' | 'rechazar' | 'darDeBaja' | 'resolverAviso';

const MENSAJES: Record<Operacion, string> = {
  confirmar: 'Reserva confirmada.',
  rechazar: 'Solicitud rechazada. El horario quedó libre.',
  darDeBaja: 'Reserva dada de baja.',
  resolverAviso: 'Aviso marcado como resuelto.',
};

/** RF-24, RF-30. La operación llega en el botón pulsado; el id, en un campo oculto. */
export async function operarReservaAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  await requerirDueno();
  const op = texto(f, 'operacion') as Operacion;
  const id = texto(f, 'id');
  const resultado = await ejecutar(async () => {
    if (!(op in MENSAJES)) throw new Error(`Operación desconocida: ${op}`);
    await servicio[op](deps, id);
  }, MENSAJES[op]);
  revalidatePath('/admin', 'layout');
  return resultado;
}

/** RF-25 */
export async function crearManualAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  await requerirDueno();
  const resultado = await ejecutar(async () => {
    const fecha = texto(f, 'fecha');
    if (!esFechaValida(fecha)) throw new Error('Fecha inválida');
    await servicio.crearManual(deps, {
      fecha,
      inicio: entero(f, 'inicio'),
      nombre: texto(f, 'nombre').slice(0, 80),
      telefono: texto(f, 'telefono').slice(0, 30),
    });
  }, 'Reserva cargada y confirmada.');
  revalidatePath('/admin', 'layout');
  return resultado;
}
