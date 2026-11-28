'use server';
import { esFechaValida, type Reserva } from '@futbol5/dominio';
import { redirect } from 'next/navigation';
import { deps } from '@/infra/contexto';
import { CAMPO_CAPTCHA, verificarCaptchaDelEntorno } from '@/infra/seguridad/captcha';
import { dispositivoId, ipCliente } from '@/infra/web/cookies';
import { ejecutar, entero, texto, type ResultadoAccion } from '@/infra/web/acciones';
import * as servicio from './servicio';

export async function solicitarTurnoAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  const fecha = texto(f, 'fecha');
  const resultado = await ejecutar(async () => {
    if (!esFechaValida(fecha)) throw new Error('Fecha inválida');
    await verificarCaptchaDelEntorno(texto(f, CAMPO_CAPTCHA), await ipCliente());
    const medio = texto(f, 'medio') === 'efectivo' ? 'efectivo' : 'transferencia';
    const monto = texto(f, 'monto') === 'total' ? 'total' : 'sena';
    return servicio.solicitarTurno(deps, {
      fecha,
      inicio: entero(f, 'inicio'),
      nombre: texto(f, 'nombre').slice(0, 80),
      telefono: texto(f, 'telefono').slice(0, 30),
      medio,
      monto,
      dispositivoId: await dispositivoId(),
    });
  });
  if (resultado.ok) redirect(`/solicitud/${resultado.datos.id}`);
  return resultado;
}

export interface ResumenCancelacion {
  telefono: string;
  codigo: string;
  reserva: Pick<Reserva, 'fecha' | 'inicio' | 'nombre' | 'estado' | 'monto' | 'reglas'>;
  aTiempo: boolean;
  cancelable: boolean;
}

/** RF-11: primero se consulta, para informar si se pierde la seña antes de cancelar. */
export async function consultarCancelacionAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<ResumenCancelacion>> {
  const telefono = texto(f, 'telefono');
  const codigo = texto(f, 'codigo');
  return ejecutar(async () => {
    const { reserva: r, aTiempo, cancelable } = await servicio.consultarParaCancelar(deps, telefono, codigo);
    return {
      telefono,
      codigo,
      aTiempo,
      cancelable,
      reserva: { fecha: r.fecha, inicio: r.inicio, nombre: r.nombre, estado: r.estado, monto: r.monto, reglas: r.reglas },
    };
  });
}

export async function cancelarAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<{ aTiempo: boolean }>> {
  return ejecutar(
    () => servicio.cancelarPorCliente(deps, texto(f, 'telefono'), texto(f, 'codigo')),
    'Su reserva fue cancelada. El horario quedó libre.',
  );
}
