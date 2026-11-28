import { aHoraAR, diaSemana, franjasDelDia, sumarDias } from '@futbol5/dominio';
import Link from 'next/link';
import { deps } from '@/infra/contexto';
import { obtenerCancha } from '@/modulos/canchas/servicio';
import { FormHoraFija } from '@/modulos/hora-fija/componentes/FormHoraFija';
import { pesos } from '@/ui/formato';

export const metadata = { title: 'Hora fija' };

export default async function HoraFija() {
  const cancha = await obtenerCancha(deps);
  // Inicios posibles por día de la semana, tomados de la próxima fecha abierta de cada uno.
  const hoy = aHoraAR(deps.ahora()).fecha;
  const horarios: Record<number, number[]> = {};
  for (let i = 0; i < 28; i++) {
    const f = sumarDias(hoy, i);
    const d = diaSemana(f);
    if (horarios[d]?.length) continue;
    horarios[d] = franjasDelDia(cancha.config, f).map((x) => x.inicio);
  }
  return (
    <div className="pila">
      <section className="tarjeta">
        <h1>Hora fija</h1>
        <p>
          Reserve el mismo día y horario todas las semanas, por un mes. Cada semana se abona la seña ({pesos(cancha.config.sena)}), que
          debe estar confirmada hasta {cancha.config.limiteHoraFijaHoras} h antes del turno; si no, esa fecha se libera.
        </p>
        <p className="suave">
          Si una fecha ya estaba reservada por otra persona, se saltea y el resto sigue. ¿Ya tiene una?{' '}
          <Link href="/hora-fija/mi-hora-fija">Consulte su hora fija</Link>.
        </p>
      </section>
      <section className="tarjeta">
        <FormHoraFija horarios={horarios} captcha={process.env.TURNSTILE_SITE_KEY} />
      </section>
    </div>
  );
}
