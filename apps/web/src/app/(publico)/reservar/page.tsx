import { esFechaValida, esUltimoMomento, fechaLarga, hhmm } from '@futbol5/dominio';
import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { FormSolicitud } from '@/modulos/reservas/componentes/FormSolicitud';
import { turnosDelDia } from '@/modulos/reservas/servicio';
import { capitalizar } from '@/ui/formato';

export const metadata = { title: 'Solicitar turno' };

export default async function Reservar({ searchParams }: { searchParams: Promise<{ fecha?: string; inicio?: string }> }) {
  const { fecha = '', inicio = '' } = await searchParams;
  const min = Number(inicio);
  const dia = esFechaValida(fecha) ? await turnosDelDia(deps, fecha) : null;
  const turno = dia?.turnos.find((t) => t.inicio === min);

  if (!dia || !turno || turno.estado !== 'libre') {
    return (
      <div className="tarjeta">
        <h1>Ese turno no está disponible</h1>
        <p>Puede que lo haya reservado otra persona.</p>
        <Link className="boton" href={esFechaValida(fecha) ? `/?fecha=${fecha}` : '/'}>
          Ver otros horarios
        </Link>
      </div>
    );
  }

  const { cancha } = dia;
  const ultimo = esUltimoMomento(cancha.config, turno, deps.ahora());
  return (
    <div className="tarjeta">
      <h1>
        {capitalizar(fechaLarga(fecha))}, {hhmm(turno.inicio)}
      </h1>
      <p className="suave">
        Al enviar la solicitud el horario queda reservado a su nombre hasta que la cancha la confirme.
      </p>
      <FormSolicitud fecha={fecha} inicio={turno.inicio} precio={cancha.config.precio} sena={cancha.config.sena} ultimoMomento={ultimo} captcha={process.env.TURNSTILE_SITE_KEY} />
    </div>
  );
}
