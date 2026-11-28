'use server';
import { fechaCorta, hhmm, nombreDia, type EstadoReserva } from '@futbol5/dominio';
import { deps } from '@/infra/contexto';
import { CAMPO_CAPTCHA, verificarCaptchaDelEntorno } from '@/infra/seguridad/captcha';
import { ejecutar, entero, texto, type ResultadoAccion } from '@/infra/web/acciones';
import { ipCliente } from '@/infra/web/cookies';
import * as servicio from './servicio';

export interface SerieCreada {
  codigo: string;
  descripcion: string;
  desde: string;
  hasta: string;
}

const resumen = (s: Awaited<ReturnType<typeof servicio.solicitar>>): SerieCreada => ({
  codigo: s.codigo,
  descripcion: `${nombreDia(s.diaSemana)} a las ${hhmm(s.inicio)}`,
  desde: fechaCorta(s.fechas[0]!),
  hasta: fechaCorta(s.fechas.at(-1)!),
});

/** RF-12 */
export async function solicitarHoraFijaAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<SerieCreada>> {
  return ejecutar(async () => {
    await verificarCaptchaDelEntorno(texto(f, CAMPO_CAPTCHA), await ipCliente());
    return resumen(
      await servicio.solicitar(deps, {
        diaSemana: entero(f, 'diaSemana'),
        inicio: entero(f, 'inicio'),
        nombre: texto(f, 'nombre').slice(0, 80),
        telefono: texto(f, 'telefono').slice(0, 30),
      }),
    );
  });
}

export interface VistaSerie {
  telefono: string;
  codigo: string;
  descripcion: string;
  estado: string;
  puedeRenovar: boolean;
  renovacionPedida: boolean;
  ventanaHoras: number;
  sena: number;
  fechas: { id: string; fecha: string; estado: EstadoReserva; cancelable: boolean; aTiempo: boolean }[];
}

/** Consulta con teléfono + código de la hora fija (RF-13, RF-14). */
export async function consultarHoraFijaAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<VistaSerie>> {
  const telefono = texto(f, 'telefono');
  const codigo = texto(f, 'codigo');
  return ejecutar(async () => {
    const c = await servicio.consultar(deps, telefono, codigo);
    const primera = c.fechas[0]?.reserva;
    return {
      telefono,
      codigo,
      descripcion: `${nombreDia(c.serie.diaSemana)} a las ${hhmm(c.serie.inicio)}`,
      estado: c.serie.estado,
      puedeRenovar: c.puedeRenovar,
      renovacionPedida: c.renovacionPedida,
      ventanaHoras: primera?.reglas.ventanaCancelacionHoras ?? 0,
      sena: primera?.reglas.sena ?? 0,
      fechas: c.fechas.map(({ reserva, cancelable, aTiempo }) => ({
        id: reserva.id,
        fecha: reserva.fecha,
        estado: reserva.estado,
        cancelable,
        aTiempo,
      })),
    };
  });
}

export async function cancelarFechaAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion> {
  return ejecutar(async () => {
    await servicio.cancelarFecha(deps, texto(f, 'telefono'), texto(f, 'codigo'), texto(f, 'reservaId'));
  }, 'Fecha cancelada. Su hora fija sigue vigente para las demás fechas. Vuelva a consultar para ver el estado.');
}

export async function renovarAccion(_previo: unknown, f: FormData): Promise<ResultadoAccion<SerieCreada>> {
  return ejecutar(async () => resumen(await servicio.renovar(deps, texto(f, 'telefono'), texto(f, 'codigo'))));
}
